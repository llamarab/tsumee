import { beforeEach, describe, expect, it, vi } from "vitest";
import { runInTransaction } from "../repositories/db";
import * as groupRepository from "../repositories/groupRepository";
import * as membershipRepository from "../repositories/membershipRepository";
import * as postRepository from "../repositories/postRepository";
import { deleteGroup, leaveGroup, removeMember, setMemberRole, updateGroup } from "./groupService";

// Repository を偽物に差し替えて、DB を使わずにグループのルールだけを確かめる
vi.mock("../repositories/db");
vi.mock("../repositories/groupRepository");
vi.mock("../repositories/inviteRepository");
vi.mock("../repositories/membershipRepository");
vi.mock("../repositories/postRepository");

const groups = vi.mocked(groupRepository);
const members = vi.mocked(membershipRepository);
const posts = vi.mocked(postRepository);
const transaction = vi.mocked(runInTransaction);

const GROUP_ID = 1;
const OWNER = 1n;
const ADMIN = 2n;
const MEMBER = 3n;

type Group = NonNullable<Awaited<ReturnType<typeof groupRepository.findGroupById>>>;
type Membership = NonNullable<Awaited<ReturnType<typeof membershipRepository.findMembership>>>;

// OWNER が作ったグループ
const group = { id: 1n, name: "グループ", description: null, createdBy: OWNER } as Group;

// 役割を決めてメンバー情報を作る
function membership(role: "admin" | "member"): Membership {
  return { role } as Membership;
}

beforeEach(() => {
  vi.resetAllMocks();
  // トランザクションは、渡された処理をそのまま動かすだけにする
  transaction.mockImplementation((fn) => fn("tx" as never));
});

describe("updateGroup", () => {
  it.each([
    ["メンバーでない", null],
    ["ふつうのメンバー", membership("member")],
  ])("%s なら forbidden", async (_, m) => {
    members.findMembership.mockResolvedValue(m);
    expect(await updateGroup(GROUP_ID, MEMBER, { name: "新", description: null })).toEqual({
      ok: false,
      reason: "forbidden",
    });
  });

  it("管理者なら変えられる", async () => {
    members.findMembership.mockResolvedValue(membership("admin"));
    expect(await updateGroup(GROUP_ID, ADMIN, { name: "新", description: null })).toEqual({
      ok: true,
    });
  });
});

describe("deleteGroup", () => {
  it("作成者でなければ(管理者でも)forbidden", async () => {
    groups.findGroupById.mockResolvedValue(group);
    expect(await deleteGroup(GROUP_ID, ADMIN, "グループ")).toEqual({
      ok: false,
      reason: "forbidden",
    });
  });

  it("ほかのメンバーがいて、グループ名が違えば name_mismatch", async () => {
    groups.findGroupById.mockResolvedValue(group);
    members.countMembers.mockResolvedValue(2);

    expect(await deleteGroup(GROUP_ID, OWNER, "ちがう名前")).toEqual({
      ok: false,
      reason: "name_mismatch",
    });
    expect(groups.deleteGroup).not.toHaveBeenCalled();
  });

  it("作成者1人だけなら、グループ名がなくても消せる。投稿は消さずに紐付けだけ外す", async () => {
    groups.findGroupById.mockResolvedValue(group);
    members.countMembers.mockResolvedValue(1);

    expect(await deleteGroup(GROUP_ID, OWNER, undefined)).toEqual({ ok: true });
    expect(posts.unlinkAllPostsFromGroup).toHaveBeenCalledWith(GROUP_ID, "tx");
    expect(groups.deleteGroup).toHaveBeenCalledWith(GROUP_ID, "tx");
  });
});

describe("leaveGroup", () => {
  it("作成者は抜けられない", async () => {
    groups.findGroupById.mockResolvedValue(group);
    expect(await leaveGroup(GROUP_ID, OWNER)).toEqual({ ok: false, reason: "owner_cannot_leave" });
  });

  it("抜けると、自分の投稿とこのグループの紐付けも外す", async () => {
    groups.findGroupById.mockResolvedValue(group);

    expect(await leaveGroup(GROUP_ID, MEMBER)).toEqual({ ok: true });
    expect(posts.unlinkUserPostsFromGroup).toHaveBeenCalledWith(MEMBER, GROUP_ID, "tx");
    expect(members.removeMember).toHaveBeenCalledWith(GROUP_ID, MEMBER, "tx");
  });
});

describe("removeMember", () => {
  it("管理者でなければ forbidden", async () => {
    members.findMembership.mockResolvedValueOnce(membership("member"));
    expect(await removeMember(GROUP_ID, MEMBER, 4n)).toEqual({ ok: false, reason: "forbidden" });
  });

  it("自分自身は除名できない", async () => {
    members.findMembership.mockResolvedValueOnce(membership("admin"));
    expect(await removeMember(GROUP_ID, ADMIN, ADMIN)).toEqual({ ok: false, reason: "self" });
  });

  it("相手がメンバーでなければ not_member", async () => {
    members.findMembership.mockResolvedValueOnce(membership("admin")).mockResolvedValueOnce(null);
    expect(await removeMember(GROUP_ID, ADMIN, MEMBER)).toEqual({
      ok: false,
      reason: "not_member",
    });
  });

  it("相手が管理者なら除名できない", async () => {
    members.findMembership
      .mockResolvedValueOnce(membership("admin"))
      .mockResolvedValueOnce(membership("admin"));
    expect(await removeMember(GROUP_ID, ADMIN, 4n)).toEqual({
      ok: false,
      reason: "target_is_admin",
    });
  });

  it("除名すると、相手の投稿とこのグループの紐付けも外す", async () => {
    members.findMembership
      .mockResolvedValueOnce(membership("admin"))
      .mockResolvedValueOnce(membership("member"));

    expect(await removeMember(GROUP_ID, ADMIN, MEMBER)).toEqual({ ok: true });
    expect(posts.unlinkUserPostsFromGroup).toHaveBeenCalledWith(MEMBER, GROUP_ID, "tx");
    expect(members.removeMember).toHaveBeenCalledWith(GROUP_ID, MEMBER, "tx");
  });
});

describe("setMemberRole", () => {
  it("作成者でなければ(管理者でも)forbidden", async () => {
    groups.findGroupById.mockResolvedValue(group);
    expect(await setMemberRole(GROUP_ID, ADMIN, MEMBER, "admin")).toEqual({
      ok: false,
      reason: "forbidden",
    });
  });

  it("作成者自身の権限は変えられない", async () => {
    groups.findGroupById.mockResolvedValue(group);
    expect(await setMemberRole(GROUP_ID, OWNER, OWNER, "member")).toEqual({
      ok: false,
      reason: "self",
    });
  });

  it("作成者なら、メンバーを管理者にできる", async () => {
    groups.findGroupById.mockResolvedValue(group);
    members.isMember.mockResolvedValue(true);

    expect(await setMemberRole(GROUP_ID, OWNER, MEMBER, "admin")).toEqual({ ok: true });
    expect(members.updateRole).toHaveBeenCalledWith(GROUP_ID, MEMBER, "admin");
  });
});
