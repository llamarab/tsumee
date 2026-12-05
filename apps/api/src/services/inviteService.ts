import { runInTransaction } from "../repositories/db";
import * as inviteRepository from "../repositories/inviteRepository";
import * as membershipRepository from "../repositories/membershipRepository";

// 招待コードの処理の中身(Service)。HTTP のこと(ステータスコードや JSON の形)は知らない。
// うまくいかなかったときは例外を投げずに { ok: false, reason } を返し、
// それを 404 や 400 に変えるのは Controller(routes/invites.ts)の役目にする

/** 参加ページに出す状態。ok: 参加できる / member: もう参加している / expired: 期限切れ / limit: 上限 */
export type InviteStatus = "ok" | "member" | UnusableReason;

/** 招待コードが使えない理由 */
type UnusableReason = "expired" | "limit";

/** 参加できなかった理由 */
export type JoinInviteError = "not_found" | UnusableReason;

// 使えない理由(使えるなら null)
function unusableReason(
  invite: { expiresAt: Date | null; maxUses: number | null; useCount: number },
  now: Date = new Date(),
): UnusableReason | null {
  if (invite.expiresAt && invite.expiresAt < now) return "expired";
  if (invite.maxUses !== null && invite.useCount >= invite.maxUses) return "limit";
  return null;
}

/** 参加ページ用:グループ名・説明と、そのユーザーから見た状態 */
export async function getInviteStatus(code: string, userId: bigint) {
  const invite = await inviteRepository.findInviteByCode(code);
  if (!invite) return { ok: false, reason: "not_found" } as const;

  // もう参加しているなら、期限切れ・上限より先に「参加済み」と伝える
  const member = await membershipRepository.isMember(invite.groupId, userId);
  const status: InviteStatus = member ? "member" : (unusableReason(invite) ?? "ok");

  return {
    ok: true,
    groupId: invite.groupId,
    groupName: invite.group.name,
    description: invite.group.description,
    status,
  } as const;
}

/** 招待コードでグループに参加する(もう参加していれば何もしない) */
export async function joinByInvite(
  code: string,
  userId: bigint,
): Promise<{ ok: true; groupId: bigint } | { ok: false; reason: JoinInviteError }> {
  const invite = await inviteRepository.findInviteByCode(code);
  if (!invite) return { ok: false, reason: "not_found" };

  const reason = unusableReason(invite);
  if (reason) return { ok: false, reason };

  // メンバーに加えるのと、使った回数を増やすのは、必ずセットで行う
  await runInTransaction(async (tx) => {
    if (await membershipRepository.isMember(invite.groupId, userId, tx)) return;
    await membershipRepository.addMember(invite.groupId, userId, "member", tx);
    await inviteRepository.incrementUseCount(invite.id, tx);
  });

  return { ok: true, groupId: invite.groupId };
}
