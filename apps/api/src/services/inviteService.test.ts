import { beforeEach, describe, expect, it, vi } from "vitest";
import { runInTransaction } from "../repositories/db";
import * as inviteRepository from "../repositories/inviteRepository";
import * as membershipRepository from "../repositories/membershipRepository";
import { getInviteStatus, joinByInvite } from "./inviteService";

// Repository を偽物に差し替えて、DB を使わずに Service のルールだけを確かめる
vi.mock("../repositories/db");
vi.mock("../repositories/inviteRepository");
vi.mock("../repositories/membershipRepository");

const repo = vi.mocked(inviteRepository);
const members = vi.mocked(membershipRepository);
const transaction = vi.mocked(runInTransaction);

type Invite = NonNullable<Awaited<ReturnType<typeof inviteRepository.findInviteByCode>>>;

// テスト用の招待コード(使える状態)。変えたい項目だけ上書きする
function makeInvite(overrides: Partial<Invite> = {}): Invite {
  return {
    id: 10n,
    groupId: 1n,
    code: "0123456789abcdef",
    createdBy: 2n,
    expiresAt: null,
    maxUses: null,
    useCount: 0,
    group: { id: 1n, name: "テストグループ", description: "説明" },
    ...overrides,
  } as Invite;
}

const CODE = "0123456789abcdef";
const USER_ID = 5n;
const PAST = new Date(Date.now() - 60_000);
const FUTURE = new Date(Date.now() + 60_000);

beforeEach(() => {
  vi.resetAllMocks();
  // トランザクションは、渡された処理をそのまま動かすだけにする
  transaction.mockImplementation((fn) => fn("tx" as never));
});

describe("getInviteStatus", () => {
  it("招待コードがなければ not_found", async () => {
    repo.findInviteByCode.mockResolvedValue(null);
    expect(await getInviteStatus(CODE, USER_ID)).toEqual({ ok: false, reason: "not_found" });
  });

  it.each([
    ["使える", {}, "ok"],
    ["期限切れ", { expiresAt: PAST }, "expired"],
    ["期限はまだ先", { expiresAt: FUTURE }, "ok"],
    ["使用回数が上限", { maxUses: 3, useCount: 3 }, "limit"],
    ["使用回数がまだ残っている", { maxUses: 3, useCount: 2 }, "ok"],
  ] as const)("%s なら %s", async (_, overrides, status) => {
    repo.findInviteByCode.mockResolvedValue(makeInvite(overrides));
    members.isMember.mockResolvedValue(false);

    expect(await getInviteStatus(CODE, USER_ID)).toEqual({
      ok: true,
      groupId: 1n,
      groupName: "テストグループ",
      description: "説明",
      status,
    });
  });

  it("もう参加していれば、期限切れでも member", async () => {
    repo.findInviteByCode.mockResolvedValue(makeInvite({ expiresAt: PAST }));
    members.isMember.mockResolvedValue(true);

    const result = await getInviteStatus(CODE, USER_ID);
    expect(result.ok && result.status).toBe("member");
  });
});

describe("joinByInvite", () => {
  it("招待コードがなければ not_found で、何も書き込まない", async () => {
    repo.findInviteByCode.mockResolvedValue(null);

    expect(await joinByInvite(CODE, USER_ID)).toEqual({ ok: false, reason: "not_found" });
    expect(transaction).not.toHaveBeenCalled();
  });

  it.each([
    ["期限切れ", { expiresAt: PAST }, "expired"],
    ["使用回数が上限", { maxUses: 1, useCount: 1 }, "limit"],
  ] as const)("%s なら %s で、何も書き込まない", async (_, overrides, reason) => {
    repo.findInviteByCode.mockResolvedValue(makeInvite(overrides));

    expect(await joinByInvite(CODE, USER_ID)).toEqual({ ok: false, reason });
    expect(transaction).not.toHaveBeenCalled();
  });

  it("使えるなら、メンバーに加えて使った回数を1増やす(同じトランザクションで)", async () => {
    repo.findInviteByCode.mockResolvedValue(makeInvite());
    members.isMember.mockResolvedValue(false);

    expect(await joinByInvite(CODE, USER_ID)).toEqual({ ok: true, groupId: 1n });
    expect(members.addMember).toHaveBeenCalledWith(1n, USER_ID, "member", "tx");
    expect(repo.incrementUseCount).toHaveBeenCalledWith(10n, "tx");
  });

  it("もう参加していれば、何も書き込まずに ok", async () => {
    repo.findInviteByCode.mockResolvedValue(makeInvite());
    members.isMember.mockResolvedValue(true);

    expect(await joinByInvite(CODE, USER_ID)).toEqual({ ok: true, groupId: 1n });
    expect(members.addMember).not.toHaveBeenCalled();
    expect(repo.incrementUseCount).not.toHaveBeenCalled();
  });
});
