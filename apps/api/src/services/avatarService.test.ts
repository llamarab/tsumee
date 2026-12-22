import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LIMITS } from "@tsumee/shared/limits";
import * as groupRepository from "../repositories/groupRepository";
import * as membershipRepository from "../repositories/membershipRepository";
import * as userRepository from "../repositories/userRepository";
import { storage } from "../storage";
import {
  avatarVersion,
  getGroupAvatarImage,
  getUserAvatarImage,
  setGroupAvatar,
  setUserAvatar,
  toAvatarImage,
} from "./avatarService";

// Repository と保存場所を偽物に差し替えて、DB や S3 を使わずにアイコンのルールだけを確かめる
vi.mock("../repositories/groupRepository");
vi.mock("../repositories/membershipRepository");
vi.mock("../repositories/userRepository");
vi.mock("../storage", () => ({
  storage: { put: vi.fn(), get: vi.fn(), delete: vi.fn() },
}));

const groups = vi.mocked(groupRepository);
const members = vi.mocked(membershipRepository);
const users = vi.mocked(userRepository);
const files = vi.mocked(storage);

const ME = 1n;
const OTHER = 2n;

/** テスト用の画像(width × height の赤い四角) */
function image(format: "png" | "jpeg", width = 400, height = 300) {
  return sharp({ create: { width, height, channels: 3, background: "#e55" } })
    [format]()
    .toBuffer();
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("toAvatarImage", () => {
  it("PNG・JPEG を 256×256 の WebP にする", async () => {
    for (const format of ["png", "jpeg"] as const) {
      const result = await toAvatarImage(await image(format));
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const meta = await sharp(result.image).metadata();
      expect([meta.format, meta.width, meta.height]).toEqual(["webp", 256, 256]);
    }
  });

  it("写真の情報(Exif)は取り除く", async () => {
    const withExif = await sharp(await image("jpeg"))
      .withExif({ IFD0: { Artist: "わたし" } })
      .jpeg()
      .toBuffer();
    expect((await sharp(withExif).metadata()).exif).toBeDefined();

    const result = await toAvatarImage(withExif);
    expect(result.ok && (await sharp(result.image).metadata()).exif).toBeFalsy();
  });

  it("空なら empty、画像でなければ not_image、大きすぎれば too_large", async () => {
    expect(await toAvatarImage(Buffer.alloc(0))).toEqual({ ok: false, reason: "empty" });
    expect(await toAvatarImage(Buffer.from("画像ではない"))).toEqual({
      ok: false,
      reason: "not_image",
    });
    expect(await toAvatarImage(Buffer.alloc(LIMITS.avatarUploadBytes + 1))).toEqual({
      ok: false,
      reason: "too_large",
    });
  });

  it("GIF など、受け付けない形式なら not_image", async () => {
    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#000" } })
      .gif()
      .toBuffer();
    expect(await toAvatarImage(gif)).toEqual({ ok: false, reason: "not_image" });
  });
});

describe("avatarVersion", () => {
  it("保存場所での名前から、ファイル名のランダムな部分を取り出す", () => {
    expect(avatarVersion("avatars/users/1/0123456789abcdef.webp")).toBe("0123456789abcdef");
    expect(avatarVersion(null)).toBeNull();
  });
});

describe("setUserAvatar", () => {
  it("新しい写真を置いてから DB を変え、古い写真を消す", async () => {
    const result = await setUserAvatar(
      { id: ME, avatarKey: "avatars/users/1/old.webp" },
      await image("png"),
    );
    expect(result.ok).toBe(true);

    const [key, body, type] = files.put.mock.calls[0];
    expect(key).toMatch(/^avatars\/users\/1\/[0-9a-f]{16}\.webp$/);
    expect(body.length).toBeGreaterThan(0);
    expect(type).toBe("image/webp");
    expect(users.updateAvatarKey).toHaveBeenCalledWith(ME, key);
    expect(files.delete).toHaveBeenCalledWith("avatars/users/1/old.webp");
    expect(result).toEqual({ ok: true, avatar: avatarVersion(key) });
  });

  it("画像でなければ、何も置かず DB も変えない", async () => {
    const result = await setUserAvatar({ id: ME, avatarKey: null }, Buffer.from("x"));
    expect(result).toEqual({ ok: false, reason: "not_image" });
    expect(files.put).not.toHaveBeenCalled();
    expect(users.updateAvatarKey).not.toHaveBeenCalled();
  });

  it("古い写真を消せなくても、変更は済ませる", async () => {
    files.delete.mockRejectedValue(new Error("S3 が落ちている"));
    const result = await setUserAvatar(
      { id: ME, avatarKey: "avatars/users/1/old.webp" },
      await image("png"),
    );
    expect(result.ok).toBe(true);
  });
});

describe("getUserAvatarImage", () => {
  beforeEach(() => {
    users.findAvatarKey.mockResolvedValue("avatars/users/2/abc.webp");
    files.get.mockResolvedValue(Buffer.from("画像"));
  });

  it("同じグループの人なら見られる", async () => {
    members.sharesGroup.mockResolvedValue(true);
    expect(await getUserAvatarImage(ME, OTHER)).toEqual(Buffer.from("画像"));
  });

  it("同じグループでなければ、写真を読まずに null", async () => {
    members.sharesGroup.mockResolvedValue(false);
    expect(await getUserAvatarImage(ME, OTHER)).toBeNull();
    expect(files.get).not.toHaveBeenCalled();
  });

  it("自分のものは、グループに入っていなくても見られる", async () => {
    expect(await getUserAvatarImage(OTHER, OTHER)).toEqual(Buffer.from("画像"));
    expect(members.sharesGroup).not.toHaveBeenCalled();
  });

  it("写真がなければ null", async () => {
    users.findAvatarKey.mockResolvedValue(null);
    expect(await getUserAvatarImage(OTHER, OTHER)).toBeNull();
  });
});

describe("グループのアイコン", () => {
  type Membership = NonNullable<Awaited<ReturnType<typeof membershipRepository.findMembership>>>;
  type Group = NonNullable<Awaited<ReturnType<typeof groupRepository.findGroupById>>>;
  const GROUP_ID = 5;
  const group = { id: 5n, avatarKey: "avatars/groups/5/old.webp" } as Group;

  beforeEach(() => {
    groups.findGroupById.mockResolvedValue(group);
    files.get.mockResolvedValue(Buffer.from("画像"));
  });

  it("管理者は写真にでき、古い写真は消える", async () => {
    members.findMembership.mockResolvedValue({ role: "admin" } as Membership);
    const result = await setGroupAvatar(GROUP_ID, ME, await image("png"));
    expect(result.ok).toBe(true);
    const [key] = files.put.mock.calls[0];
    expect(key).toMatch(/^avatars\/groups\/5\/[0-9a-f]{16}\.webp$/);
    expect(groups.updateGroupAvatarKey).toHaveBeenCalledWith(GROUP_ID, key);
    expect(files.delete).toHaveBeenCalledWith("avatars/groups/5/old.webp");
  });

  it.each([
    ["ふつうのメンバー", { role: "member" } as Membership],
    ["メンバーでない人", null],
  ])("%s は写真にできない", async (_, membership) => {
    members.findMembership.mockResolvedValue(membership);
    expect(await setGroupAvatar(GROUP_ID, ME, await image("png"))).toEqual({
      ok: false,
      reason: "forbidden",
    });
    expect(files.put).not.toHaveBeenCalled();
    expect(groups.updateGroupAvatarKey).not.toHaveBeenCalled();
  });

  it("画像はメンバーだけが見られる", async () => {
    members.findMembership.mockResolvedValue({ role: "member" } as Membership);
    expect(await getGroupAvatarImage(ME, GROUP_ID)).toEqual(Buffer.from("画像"));

    members.findMembership.mockResolvedValue(null);
    expect(await getGroupAvatarImage(ME, GROUP_ID)).toBeNull();
  });
});
