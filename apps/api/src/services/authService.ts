import crypto from "node:crypto";
import type { User } from "@noname/db";
import { LIMITS } from "@noname/shared/limits";
import type { GoogleProfile } from "../google";
import { sendMail } from "../mailer";
import {
  CODE_TTL_MS,
  codeMatches,
  generateCode,
  hashCode,
  MAX_CODE_ATTEMPTS,
  RESEND_INTERVAL_MS,
} from "./verificationCode";
import { runInTransaction } from "../repositories/db";
import * as pendingLoginRepository from "../repositories/pendingLoginRepository";
import * as sessionRepository from "../repositories/sessionRepository";
import * as userRepository from "../repositories/userRepository";

// ログイン・ログアウト・セッションの処理の中身(Service)。HTTP のこと(Cookie など)は知らない。
// パスワードは使わない。ログインは次の2つ:
// - メールアドレスでログイン
//   1. requestLoginCode: 6桁の認証コードをメールで送る(登録済みかどうかに関係なく同じ)
//   2. verifyLoginCode: コードが合ったら、登録済みの人はそのままログイン。初めての人はユーザー名の入力へ
//   3. chooseUsername: 初めての人がユーザー名を決めたら、ユーザーを作ってログイン
//   (resendLoginCode: コードを送り直す)
// - Google でログイン(loginWithGoogle)
//   登録済み(Google のアカウントの番号か、同じメールアドレス)ならそのままログイン。初めての人はユーザー名の入力へ

// ログインの有効期間(30日)
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30;
// メールアドレスの確認が済んでから、ユーザー名を決めるまでの期限(30分)
const USERNAME_STEP_TTL_MS = 1000 * 60 * 30;

// コードの作り方・期限・回数のルールは verificationCode.ts(メールアドレスの変更と同じ)
export { MAX_CODE_ATTEMPTS, RESEND_INTERVAL_MS } from "./verificationCode";

/** ログインできたときの、セッションのトークンと期限 */
type Session = { token: string; expiresAt: Date };

/**
 * ログインの手続きの結果。
 * - logged_in: ログインできた(セッションを作った)
 * - needs_username: 初めての人なので、ユーザー名を決めてもらう(loginToken は次の画面の目印)
 */
export type LoginResult =
  | { status: "logged_in"; userId: bigint; session: Session }
  | { status: "needs_username"; loginToken: string };

/** 推測できない目印・トークンを作る(64文字の16進数) */
function randomToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/** セッションを作る(ログインする) */
async function createSession(userId: bigint): Promise<Session> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await sessionRepository.createSession(token, userId, expiresAt);
  return { token, expiresAt };
}

/** ログインの認証コードのメールを送る */
async function sendLoginCodeMail(email: string, code: string): Promise<void> {
  await sendMail({
    to: email,
    subject: "【招待制グループブログ】ログインの認証コード",
    text: [
      "招待制グループブログのログインの画面に、次の認証コードを入力してください。",
      "",
      `認証コード: ${code}`,
      "",
      `このコードの有効期限は${CODE_TTL_MS / 60000}分です。`,
      "心当たりがない場合は、このメールを破棄してください。",
    ].join("\n"),
  });
}

// ---- メールアドレスでログイン ----

/**
 * 認証コードをメールで送る。成功したら、コード入力の画面で使う目印(トークン)を返す。
 * 登録済みかどうかは、ここでは教えない(メールアドレスが登録されているかを外から探れないように)。
 * メールを送れなければ mail_failed(手続きは残さない。error はログ用)
 */
export async function requestLoginCode(
  email: string,
): Promise<{ ok: true; token: string } | { ok: false; reason: "mail_failed"; error: unknown }> {
  const token = randomToken();
  const code = generateCode();
  const now = new Date();

  // 同じメールアドレスで前に始めていたら、古いほうは消して作り直す。
  // (トランザクションにはしない。MySQL では、まだない行の範囲を消す処理と追加を
  //  同時に何人も行うと、互いに待ち合って(デッドロック)失敗することがあるため。
  //  同じメールアドレスの手続きが2つ残っても、ログインが終わったときにまとめて消すので困らない)
  await pendingLoginRepository.deletePendingLoginsByEmail(email);
  await pendingLoginRepository.createPendingLogin({
    token,
    email,
    codeHash: hashCode(code),
    expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    lastSentAt: now,
  });

  try {
    await sendLoginCodeMail(email, code);
  } catch (error) {
    await pendingLoginRepository.deletePendingLoginsByEmail(email);
    return { ok: false, reason: "mail_failed", error };
  }
  return { ok: true, token };
}

/**
 * 次の画面に出す、手続きの中身(見つからない・期限切れなら null)。
 * step は、コードの入力待ち(code)か、ユーザー名の入力待ち(username)か
 */
export async function findPendingLogin(token: string): Promise<{
  email: string;
  step: "code" | "username";
  suggestedName: string | null;
} | null> {
  const pending = await pendingLoginRepository.findPendingLoginByToken(token);
  if (!pending) return null;
  // ユーザー名の入力待ちが期限切れなら、最初からやり直してもらう(コードの期限切れは、再送できるので出す)
  if (pending.verifiedAt && pending.expiresAt < new Date()) return null;
  return {
    email: pending.email,
    step: pending.verifiedAt ? "username" : "code",
    suggestedName: pending.suggestedName,
  };
}

export type VerifyLoginCodeError =
  | "not_found" // 手続きがない(ログインが終わった・やり直した・目印が違う)
  | "too_many_attempts" // 間違えすぎて、このコードはもう使えない
  | "expired" // コードの有効期限が切れた
  | "invalid_code"; // コードが違う

/** 認証コードを確かめる。合っていたら、登録済みの人はログイン、初めての人はユーザー名の入力へ */
export async function verifyLoginCode(input: {
  token: string;
  code: string;
}): Promise<{ ok: true; result: LoginResult } | { ok: false; reason: VerifyLoginCodeError }> {
  const pending = await pendingLoginRepository.findPendingLoginByToken(input.token);
  // コードの確認が済んでいる(ユーザー名の入力待ち)なら、もうコードは受け付けない
  if (!pending || !pending.codeHash || pending.verifiedAt)
    return { ok: false, reason: "not_found" };
  if (pending.attempts >= MAX_CODE_ATTEMPTS) return { ok: false, reason: "too_many_attempts" };
  if (pending.expiresAt < new Date()) return { ok: false, reason: "expired" };

  if (!codeMatches(input.code, pending.codeHash)) {
    await pendingLoginRepository.incrementAttempts(pending.id);
    return {
      ok: false,
      reason: pending.attempts + 1 >= MAX_CODE_ATTEMPTS ? "too_many_attempts" : "invalid_code",
    };
  }

  const user = await userRepository.findUserByEmail(pending.email);
  if (user) {
    // 登録済みの人: ログインして、手続きは消す
    await pendingLoginRepository.deletePendingLoginsByEmail(pending.email);
    return {
      ok: true,
      result: { status: "logged_in", userId: user.id, session: await createSession(user.id) },
    };
  }

  // 初めての人: メールアドレスの確認が済んだことにして、ユーザー名を決めてもらう
  const now = new Date();
  await pendingLoginRepository.markVerified(pending.id, {
    verifiedAt: now,
    expiresAt: new Date(now.getTime() + USERNAME_STEP_TTL_MS),
  });
  return { ok: true, result: { status: "needs_username", loginToken: pending.token } };
}

/**
 * 認証コードを送り直す(新しいコードにして、間違えた回数を0に戻す)。
 * - 手続きがない(コードの確認が済んでいる場合も)なら not_found
 * - 前に送ってから60秒たっていなければ too_soon(あと何秒かを返す)
 */
export async function resendLoginCode(
  token: string,
): Promise<
  | { ok: true }
  | { ok: false; reason: "not_found" }
  | { ok: false; reason: "mail_failed"; error: unknown }
  | { ok: false; reason: "too_soon"; retryAfterSeconds: number }
> {
  const pending = await pendingLoginRepository.findPendingLoginByToken(token);
  if (!pending || !pending.lastSentAt || pending.verifiedAt) {
    return { ok: false, reason: "not_found" };
  }

  const now = new Date();
  const waitMs = pending.lastSentAt.getTime() + RESEND_INTERVAL_MS - now.getTime();
  if (waitMs > 0) {
    return { ok: false, reason: "too_soon", retryAfterSeconds: Math.ceil(waitMs / 1000) };
  }

  const code = generateCode();
  await pendingLoginRepository.replaceCode(pending.id, {
    codeHash: hashCode(code),
    expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    lastSentAt: now,
  });
  try {
    await sendLoginCodeMail(pending.email, code);
  } catch (error) {
    return { ok: false, reason: "mail_failed", error };
  }
  return { ok: true };
}

export type ChooseUsernameError =
  | "not_found" // 手続きがない・まだコードの確認が済んでいない
  | "expired" // ユーザー名を決めるまでの期限が切れた
  | "email_taken"; // 確認している間に、同じメールアドレスで登録された

/** 初めての人が、ユーザー名を決める。ユーザーを作ってログインする */
export async function chooseUsername(input: {
  token: string;
  username: string;
}): Promise<
  { ok: true; userId: bigint; session: Session } | { ok: false; reason: ChooseUsernameError }
> {
  const pending = await pendingLoginRepository.findPendingLoginByToken(input.token);
  if (!pending || !pending.verifiedAt) return { ok: false, reason: "not_found" };
  if (pending.expiresAt < new Date()) return { ok: false, reason: "expired" };

  // ユーザーを作るのと、手続きを消すのは、どちらかだけにならないようにまとめて行う
  // (トランザクションの中では id で消す。メールアドレスで消すと、ほかの人の手続きの追加と
  //  待ち合って(デッドロック)失敗することがあるため)
  const created = await runInTransaction(async (tx) => {
    if (await userRepository.findUserByEmail(pending.email, tx)) return null;
    const user = await userRepository.createUser(
      { username: input.username, email: pending.email, googleSub: pending.googleSub },
      tx,
    );
    await pendingLoginRepository.deletePendingLogin(pending.id, tx);
    return user;
  });
  if (!created) return { ok: false, reason: "email_taken" };

  // 同じメールアドレスの、ほかの手続き(もう使えない)も消しておく
  await pendingLoginRepository.deletePendingLoginsByEmail(pending.email);
  return { ok: true, userId: created.id, session: await createSession(created.id) };
}

// ---- Google でログイン ----

/**
 * Google のアカウントでログインする(Google とのやり取りは google.ts で済ませてから呼ぶ)。
 * - Google がメールアドレスを確認していなければ email_not_verified
 * - 同じ Google のアカウントで登録済み → ログイン
 * - 同じメールアドレスで登録済み(メールで登録した人) → その人に Google を結び付けてログイン
 *   (ただし、その人がすでに別の Google のアカウントを結び付けていたら google_mismatch)
 * - 初めての人 → ユーザー名の入力へ(Google の名前を、最初から欄に入れておく)
 */
export async function loginWithGoogle(
  profile: GoogleProfile,
): Promise<
  | { ok: true; result: LoginResult }
  | { ok: false; reason: "email_not_verified" | "google_mismatch" }
> {
  if (!profile.emailVerified) return { ok: false, reason: "email_not_verified" };

  const bySub = await userRepository.findUserByGoogleSub(profile.sub);
  const user: User | null = bySub ?? (await userRepository.findUserByEmail(profile.email));
  if (user) {
    if (!user.googleSub) await userRepository.linkGoogleSub(user.id, profile.sub);
    else if (user.googleSub !== profile.sub) return { ok: false, reason: "google_mismatch" };
    return {
      ok: true,
      result: { status: "logged_in", userId: user.id, session: await createSession(user.id) },
    };
  }

  const loginToken = randomToken();
  const now = new Date();
  await pendingLoginRepository.deletePendingLoginsByEmail(profile.email);
  await pendingLoginRepository.createPendingLogin({
    token: loginToken,
    email: profile.email,
    googleSub: profile.sub,
    // ユーザー名の上限より長い名前は、切って入れる(欄で直してもらう)
    suggestedName: profile.name
      ? Array.from(profile.name).slice(0, LIMITS.username).join("")
      : null,
    verifiedAt: now,
    expiresAt: new Date(now.getTime() + USERNAME_STEP_TTL_MS),
  });
  return { ok: true, result: { status: "needs_username", loginToken } };
}

// ---- セッション ----

/** ログアウトする(セッションを消す)。消したセッションの持ち主の id を返す(無かったら null) */
export async function logout(token: string): Promise<bigint | null> {
  const userId = await sessionRepository.findSessionOwnerId(token);
  await sessionRepository.deleteSession(token);
  return userId;
}

/** セッションのトークンから、ログイン中のユーザーを探す。見つからない・期限切れなら null */
export async function findUserBySession(token: string): Promise<User | null> {
  const session = await sessionRepository.findSessionWithUser(token);
  if (!session) return null;

  if (session.expiresAt < new Date()) {
    // 期限切れのセッションは掃除しておく
    await sessionRepository.deleteSession(token);
    return null;
  }

  return session.user;
}
