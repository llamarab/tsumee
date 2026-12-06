import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendMail } from "../mailer";
import * as groupRepository from "../repositories/groupRepository";
import * as inviteRepository from "../repositories/inviteRepository";
import * as membershipRepository from "../repositories/membershipRepository";
import * as pendingEmailChangeRepository from "../repositories/pendingEmailChangeRepository";
import * as postRepository from "../repositories/postRepository";
import * as sessionRepository from "../repositories/sessionRepository";
import * as userRepository from "../repositories/userRepository";
import { deleteAccount, requestEmailChange, verifyEmailChange } from "./accountService";
import { MAX_CODE_ATTEMPTS } from "./verificationCode";

// Repository・メールを偽物に差し替えて、DB を使わずにルールだけを確かめる
vi.mock("../mailer");
vi.mock("../repositories/groupRepository");
vi.mock("../repositories/inviteRepository");
vi.mock("../repositories/membershipRepository");
vi.mock("../repositories/pendingEmailChangeRepository");
vi.mock("../repositories/pendingLoginRepository");
vi.mock("../repositories/postRepository");
vi.mock("../repositories/sessionRepository");
vi.mock("../repositories/userRepository");
// トランザクションは、DB を使わずに渡された処理をそのまま動かす
vi.mock("../repositories/db", () => ({
  runInTransaction: (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
}));

const users = vi.mocked(userRepository);
const pendings = vi.mocked(pendingEmailChangeRepository);
const groups = vi.mocked(groupRepository);
const memberships = vi.mocked(membershipRepository);
const mail = vi.mocked(sendMail);

type Pending = NonNullable<
  Awaited<ReturnType<typeof pendingEmailChangeRepository.findPendingEmailChange>>
>;
type FoundUser = NonNullable<Awaited<ReturnType<typeof userRepository.findUserByEmail>>>;

const user = { id: 1n, email: "me@example.com", username: "わたし" };
const sha256 = (text: string) => crypto.createHash("sha256").update(text).digest("hex");

/** 変更待ち(コードは 123456、10分後まで有効、まだ間違えていない、2分前に送った) */
function pending(overrides: Partial<Pending> = {}): Pending {
  return {
    id: 3n,
    userId: 1n,
    newEmail: "new@example.com",
    codeHash: sha256("123456"),
    attempts: 0,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    lastSentAt: new Date(Date.now() - 2 * 60 * 1000),
    createdAt: new Date(),
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("requestEmailChange", () => {
  it.each([
    ["今と同じアドレス", "me@example.com", null, "same_email"],
    ["ほかの人が使っている", "new@example.com", { id: 2n } as FoundUser, "email_taken"],
  ])("%s なら送らない", async (_, email, found, reason) => {
    users.findUserByEmail.mockResolvedValue(found);

    expect(await requestEmailChange(user, { email })).toEqual({ ok: false, reason });
    expect(mail).not.toHaveBeenCalled();
  });

  it("前に送ってから60秒たっていなければ too_soon", async () => {
    users.findUserByEmail.mockResolvedValue(null);
    pendings.findPendingEmailChange.mockResolvedValue(
      pending({ lastSentAt: new Date(Date.now() - 10 * 1000) }),
    );

    expect(await requestEmailChange(user, { email: "x@example.com" })).toMatchObject({
      ok: false,
      reason: "too_soon",
    });
    expect(mail).not.toHaveBeenCalled();
  });

  it("新しいアドレスにコードを送り、DB にはコードのハッシュを入れる", async () => {
    users.findUserByEmail.mockResolvedValue(null);
    pendings.findPendingEmailChange.mockResolvedValue(null);

    expect(await requestEmailChange(user, { email: "new@example.com" })).toEqual({
      ok: true,
    });
    const sent = mail.mock.calls[0]![0];
    expect(sent.to).toBe("new@example.com");
    const code = /認証コード: (\d{6})/.exec(sent.text)?.[1];
    expect(pendings.upsertPendingEmailChange).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 1n, newEmail: "new@example.com", codeHash: sha256(code!) }),
    );
  });
});

describe("verifyEmailChange", () => {
  it.each([
    ["変更待ちがない", null, "not_found"],
    [
      `${MAX_CODE_ATTEMPTS}回間違えた`,
      pending({ attempts: MAX_CODE_ATTEMPTS }),
      "too_many_attempts",
    ],
    ["期限が切れた", pending({ expiresAt: new Date(Date.now() - 1000) }), "expired"],
  ])("%s なら、正しいコードでも変えない", async (_, found, reason) => {
    pendings.findPendingEmailChange.mockResolvedValue(found);
    expect(await verifyEmailChange(1n, "123456")).toEqual({ ok: false, reason });
    expect(users.updateEmail).not.toHaveBeenCalled();
  });

  it("コードが違えば invalid_code で、間違えた回数を増やす", async () => {
    pendings.findPendingEmailChange.mockResolvedValue(pending());
    expect(await verifyEmailChange(1n, "000000")).toEqual({ ok: false, reason: "invalid_code" });
    expect(pendings.incrementAttempts).toHaveBeenCalledWith(1n);
  });

  it("合っていたらメールアドレスを変えて、変更待ちを消す", async () => {
    pendings.findPendingEmailChange.mockResolvedValue(pending());
    users.findUserByEmail.mockResolvedValue(null);

    expect(await verifyEmailChange(1n, "123456")).toEqual({ ok: true, email: "new@example.com" });
    expect(users.updateEmail).toHaveBeenCalledWith(1n, "new@example.com", "tx");
    expect(pendings.deletePendingEmailChange).toHaveBeenCalledWith(1n, "tx");
  });
});

describe("deleteAccount", () => {
  it("確認のユーザー名が本人のものと違えば username_mismatch で、何も消さない", async () => {
    expect(await deleteAccount(user, "ほかの人")).toEqual({
      ok: false,
      reason: "username_mismatch",
    });
    expect(users.deleteUser).not.toHaveBeenCalled();
  });

  it("ほかに管理者がいない作成者のグループがあれば、そのグループ名を返して何も消さない", async () => {
    groups.listGroupsCreatedBy.mockResolvedValue([
      { id: 10n, name: "引き継げる" },
      { id: 11n, name: "引き継げない" },
    ]);
    memberships.findOtherAdminId.mockImplementation(async (groupId) =>
      groupId === 10n ? 5n : null,
    );

    expect(await deleteAccount(user, "わたし")).toEqual({
      ok: false,
      reason: "groups_without_admin",
      groupNames: ["引き継げない"],
    });
    expect(groups.transferOwnership).not.toHaveBeenCalled();
    expect(users.deleteUser).not.toHaveBeenCalled();
  });

  it("作成者のグループをほかの管理者に引き継ぎ、本人のデータを全部消す", async () => {
    groups.listGroupsCreatedBy.mockResolvedValue([{ id: 10n, name: "グループ" }]);
    memberships.findOtherAdminId.mockResolvedValue(5n);

    expect(await deleteAccount(user, "わたし")).toEqual({ ok: true });
    expect(groups.transferOwnership).toHaveBeenCalledWith(10n, 5n, "tx");
    expect(vi.mocked(inviteRepository).deleteInviteCodesCreatedBy).toHaveBeenCalledWith(1n, "tx");
    expect(vi.mocked(postRepository).deletePostsOfAuthor).toHaveBeenCalledWith(1n, "tx");
    expect(memberships.removeAllMembershipsOfUser).toHaveBeenCalledWith(1n, "tx");
    expect(vi.mocked(sessionRepository).deleteAllSessionsOfUser).toHaveBeenCalledWith(1n, "tx");
    expect(users.deleteUser).toHaveBeenCalledWith(1n, "tx");
  });
});
