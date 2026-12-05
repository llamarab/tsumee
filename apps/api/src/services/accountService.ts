import type { User } from "@noname/db";
import { sendMail } from "../mailer";
import { hashPassword, verifyPassword } from "../password";
import { runInTransaction } from "../repositories/db";
import * as groupRepository from "../repositories/groupRepository";
import * as inviteRepository from "../repositories/inviteRepository";
import * as membershipRepository from "../repositories/membershipRepository";
import * as pendingEmailChangeRepository from "../repositories/pendingEmailChangeRepository";
import * as pendingSignupRepository from "../repositories/pendingSignupRepository";
import * as postRepository from "../repositories/postRepository";
import * as sessionRepository from "../repositories/sessionRepository";
import * as userRepository from "../repositories/userRepository";
import {
  CODE_TTL_MS,
  codeMatches,
  generateCode,
  hashCode,
  MAX_CODE_ATTEMPTS,
  RESEND_INTERVAL_MS,
} from "./verificationCode";

// 登録内容の変更(ユーザー名・パスワード・メールアドレス)と、アカウントの削除の処理の中身(Service)

/** ユーザー名を変える */
export async function updateUsername(userId: bigint, username: string): Promise<void> {
  await userRepository.updateUsername(userId, username);
}

/**
 * パスワードを変える。今のパスワードが違えば invalid_password。
 * 変えたら、今使っている端末(currentToken)以外のログインは切る
 */
export async function changePassword(
  user: Pick<User, "id" | "passwordHash">,
  input: { currentPassword: string; newPassword: string },
  currentToken: string,
): Promise<{ ok: true } | { ok: false; reason: "invalid_password" }> {
  if (!(await verifyPassword(user.passwordHash, input.currentPassword))) {
    return { ok: false, reason: "invalid_password" };
  }
  await userRepository.updatePasswordHash(user.id, await hashPassword(input.newPassword));
  await sessionRepository.deleteOtherSessions(user.id, currentToken);
  return { ok: true };
}

// ---- メールアドレスの変更(新しいアドレスに認証コードを送り、合っていたら変える) ----

/** メールアドレスの変更の認証コードのメールを送る */
async function sendEmailChangeMail(email: string, code: string): Promise<void> {
  await sendMail({
    to: email,
    subject: "【招待制グループブログ】メールアドレス変更の認証コード",
    text: [
      "メールアドレスの変更の画面に、次の認証コードを入力してください。",
      "",
      `認証コード: ${code}`,
      "",
      `このコードの有効期限は${CODE_TTL_MS / 60000}分です。`,
      "心当たりがない場合は、このメールを破棄してください。",
    ].join("\n"),
  });
}

/** メールアドレスの変更を頼めなかった理由 */
export type RequestEmailChangeError =
  | "invalid_password" // 今のパスワードが違う
  | "same_email" // 今と同じアドレス
  | "email_taken"; // ほかの人が使っている

/**
 * メールアドレスの変更を始める。新しいアドレスに認証コードを送る。
 * 前の変更待ちがあれば上書きする(別のアドレスにし直せる)
 */
export async function requestEmailChange(
  user: Pick<User, "id" | "email" | "passwordHash">,
  input: { email: string; password: string },
): Promise<
  | { ok: true }
  | { ok: false; reason: RequestEmailChangeError }
  | { ok: false; reason: "too_soon"; retryAfterSeconds: number }
  | { ok: false; reason: "mail_failed"; error: unknown }
> {
  if (!(await verifyPassword(user.passwordHash, input.password))) {
    return { ok: false, reason: "invalid_password" };
  }
  if (input.email === user.email) return { ok: false, reason: "same_email" };
  if (await userRepository.findUserByEmail(input.email))
    return { ok: false, reason: "email_taken" };

  // 前に送ってから60秒たっていなければ、送らない(別のアドレスでも、メールを大量に送らせないように)
  const now = new Date();
  const existing = await pendingEmailChangeRepository.findPendingEmailChange(user.id);
  const waitMs = existing ? existing.lastSentAt.getTime() + RESEND_INTERVAL_MS - now.getTime() : 0;
  if (waitMs > 0) {
    return { ok: false, reason: "too_soon", retryAfterSeconds: Math.ceil(waitMs / 1000) };
  }

  const code = generateCode();
  await pendingEmailChangeRepository.upsertPendingEmailChange({
    userId: user.id,
    newEmail: input.email,
    codeHash: hashCode(code),
    expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    lastSentAt: now,
  });
  try {
    await sendEmailChangeMail(input.email, code);
  } catch (error) {
    await pendingEmailChangeRepository.deletePendingEmailChange(user.id);
    return { ok: false, reason: "mail_failed", error };
  }
  return { ok: true };
}

/** 変更待ちの新しいメールアドレス(なければ null)。コード入力の欄を出すかどうかに使う */
export async function findPendingEmail(userId: bigint): Promise<string | null> {
  const pending = await pendingEmailChangeRepository.findPendingEmailChange(userId);
  return pending?.newEmail ?? null;
}

export type VerifyEmailChangeError =
  | "not_found" // 変更待ちがない
  | "too_many_attempts" // 間違えすぎて、このコードはもう使えない
  | "expired" // コードの有効期限が切れた
  | "invalid_code" // コードが違う
  | "email_taken"; // 確認している間に、ほかの人がそのアドレスで登録した

/** 認証コードを確かめる。合っていたらメールアドレスを変える */
export async function verifyEmailChange(
  userId: bigint,
  code: string,
): Promise<{ ok: true; email: string } | { ok: false; reason: VerifyEmailChangeError }> {
  const pending = await pendingEmailChangeRepository.findPendingEmailChange(userId);
  if (!pending) return { ok: false, reason: "not_found" };
  if (pending.attempts >= MAX_CODE_ATTEMPTS) return { ok: false, reason: "too_many_attempts" };
  if (pending.expiresAt < new Date()) return { ok: false, reason: "expired" };

  if (!codeMatches(code, pending.codeHash)) {
    await pendingEmailChangeRepository.incrementAttempts(userId);
    return {
      ok: false,
      reason: pending.attempts + 1 >= MAX_CODE_ATTEMPTS ? "too_many_attempts" : "invalid_code",
    };
  }

  return runInTransaction(async (tx) => {
    if (await userRepository.findUserByEmail(pending.newEmail, tx)) {
      await pendingEmailChangeRepository.deletePendingEmailChange(userId, tx);
      return { ok: false, reason: "email_taken" } as const;
    }
    await userRepository.updateEmail(userId, pending.newEmail, tx);
    await pendingEmailChangeRepository.deletePendingEmailChange(userId, tx);
    return { ok: true, email: pending.newEmail } as const;
  });
}

/** メールアドレスの変更の認証コードを送り直す(新しいコードにして、間違えた回数を0に戻す) */
export async function resendEmailChangeCode(
  userId: bigint,
): Promise<
  | { ok: true }
  | { ok: false; reason: "not_found" }
  | { ok: false; reason: "too_soon"; retryAfterSeconds: number }
  | { ok: false; reason: "mail_failed"; error: unknown }
> {
  const pending = await pendingEmailChangeRepository.findPendingEmailChange(userId);
  if (!pending) return { ok: false, reason: "not_found" };

  const now = new Date();
  const waitMs = pending.lastSentAt.getTime() + RESEND_INTERVAL_MS - now.getTime();
  if (waitMs > 0) {
    return { ok: false, reason: "too_soon", retryAfterSeconds: Math.ceil(waitMs / 1000) };
  }

  const code = generateCode();
  await pendingEmailChangeRepository.replaceCode(userId, {
    codeHash: hashCode(code),
    expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    lastSentAt: now,
  });
  try {
    await sendEmailChangeMail(pending.newEmail, code);
  } catch (error) {
    return { ok: false, reason: "mail_failed", error };
  }
  return { ok: true };
}

/** メールアドレスの変更をやめる */
export async function cancelEmailChange(userId: bigint): Promise<void> {
  await pendingEmailChangeRepository.deletePendingEmailChange(userId);
}

// ---- アカウントの削除 ----

/**
 * アカウントを消す。
 * - 今のパスワードが違えば invalid_password
 * - 作成者のグループは、ほかの管理者(一番早く参加した人)に引き継ぐ。
 *   管理者がほかにいないグループがあれば groups_without_admin(そのグループ名を返す)で、何も消さない
 * - 本人の投稿・メンバー情報・作った招待コード・セッション・メールアドレスの変更待ちも一緒に消す
 */
export async function deleteAccount(
  user: Pick<User, "id" | "email" | "passwordHash">,
  password: string,
): Promise<
  | { ok: true }
  | { ok: false; reason: "invalid_password" }
  | { ok: false; reason: "groups_without_admin"; groupNames: string[] }
> {
  if (!(await verifyPassword(user.passwordHash, password))) {
    return { ok: false, reason: "invalid_password" };
  }

  // 作成者のグループを、誰に引き継ぐか決める
  const ownedGroups = await groupRepository.listGroupsCreatedBy(user.id);
  const transfers: { groupId: bigint; newOwnerId: bigint }[] = [];
  const groupsWithoutAdmin: string[] = [];
  for (const group of ownedGroups) {
    const newOwnerId = await membershipRepository.findOtherAdminId(group.id, user.id);
    if (newOwnerId === null) groupsWithoutAdmin.push(group.name);
    else transfers.push({ groupId: group.id, newOwnerId });
  }
  if (groupsWithoutAdmin.length > 0) {
    return { ok: false, reason: "groups_without_admin", groupNames: groupsWithoutAdmin };
  }

  await runInTransaction(async (tx) => {
    for (const { groupId, newOwnerId } of transfers) {
      await groupRepository.transferOwnership(groupId, newOwnerId, tx);
    }
    await inviteRepository.deleteInviteCodesCreatedBy(user.id, tx);
    await postRepository.deletePostsOfAuthor(user.id, tx);
    await membershipRepository.removeAllMembershipsOfUser(user.id, tx);
    await sessionRepository.deleteAllSessionsOfUser(user.id, tx);
    await pendingEmailChangeRepository.deletePendingEmailChange(user.id, tx);
    await userRepository.deleteUser(user.id, tx);
  });
  // 同じメールアドレスの仮登録が残っていれば、それも消しておく(トランザクションの外で消す。authService の理由と同じ)
  await pendingSignupRepository.deletePendingSignupsByEmail(user.email);
  return { ok: true };
}
