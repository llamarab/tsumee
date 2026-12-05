import crypto from "node:crypto";
import type { User } from "@noname/db";
import { sendMail } from "../mailer";
import { hashPassword, verifyPassword } from "../password";
import { runInTransaction } from "../repositories/db";
import * as pendingSignupRepository from "../repositories/pendingSignupRepository";
import * as sessionRepository from "../repositories/sessionRepository";
import * as userRepository from "../repositories/userRepository";

// 登録・ログイン・ログアウト・セッションの処理の中身(Service)。HTTP のこと(Cookie など)は知らない

// ログインの有効期間(30日)
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30;

// ---- 登録(メールアドレスの確認つき) ----
// 1. signup: 入力を仮登録に入れ、6桁の認証コードをメールで送る
// 2. verifySignup: コードが合っていたら users に作り、仮登録を消す
// 3. resendSignupCode: コードを送り直す

// コードの有効期限(10分)
const CODE_TTL_MS = 1000 * 60 * 10;
// コードを間違えられる回数(6桁を総当たりで当てられないように)
export const MAX_CODE_ATTEMPTS = 5;
// コードを送り直せるまでの時間(60秒。メールを大量に送らせないように)
export const RESEND_INTERVAL_MS = 1000 * 60;

/** 6桁の認証コードを作る(000000〜999999。暗号用の乱数を使う) */
function generateCode(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

/** コードのハッシュ。DB にはコードそのものではなく、これを入れる */
function hashCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

/** 入力されたコードが、DB のハッシュと合うか(かかる時間で中身を推測されないように比べる) */
function codeMatches(code: string, codeHash: string): boolean {
  return crypto.timingSafeEqual(Buffer.from(hashCode(code)), Buffer.from(codeHash));
}

/** 認証コードのメールを送る */
async function sendCodeMail(email: string, code: string): Promise<void> {
  await sendMail({
    to: email,
    subject: "【招待制グループブログ】登録の認証コード",
    text: [
      "招待制グループブログへの登録ありがとうございます。",
      "登録の画面に、次の認証コードを入力してください。",
      "",
      `認証コード: ${code}`,
      "",
      `このコードの有効期限は${CODE_TTL_MS / 60000}分です。`,
      "心当たりがない場合は、このメールを破棄してください。",
    ].join("\n"),
  });
}

/**
 * 仮登録して、認証コードをメールで送る。
 * 成功したら、コード入力の画面で使う目印(トークン)を返す。
 * - 同じメールアドレスのユーザーがいれば email_taken
 * - メールを送れなければ mail_failed(仮登録は残さない。error はログ用)
 */
export async function signup(input: {
  username: string;
  email: string;
  password: string;
}): Promise<
  | { ok: true; token: string }
  | { ok: false; reason: "email_taken" }
  | { ok: false; reason: "mail_failed"; error: unknown }
> {
  const existing = await userRepository.findUserByEmail(input.email);
  if (existing) return { ok: false, reason: "email_taken" };

  const token = crypto.randomBytes(32).toString("hex");
  const code = generateCode();
  const now = new Date();
  const passwordHash = await hashPassword(input.password);

  // 同じメールアドレスで前に仮登録していたら、古いほうは消して作り直す。
  // (トランザクションにはしない。MySQL では、まだない行の範囲を消す処理と追加を
  //  同時に何人も行うと、互いに待ち合って(デッドロック)失敗することがあるため。
  //  同じメールアドレスの仮登録が2つ残っても、本登録のときにまとめて消すので困らない)
  await pendingSignupRepository.deletePendingSignupsByEmail(input.email);
  await pendingSignupRepository.createPendingSignup({
    token,
    username: input.username,
    email: input.email,
    passwordHash,
    codeHash: hashCode(code),
    expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    lastSentAt: now,
  });

  try {
    await sendCodeMail(input.email, code);
  } catch (error) {
    await pendingSignupRepository.deletePendingSignupsByEmail(input.email);
    return { ok: false, reason: "mail_failed", error };
  }
  return { ok: true, token };
}

/** コード入力の画面に出す、仮登録のメールアドレス(見つからなければ null) */
export async function findPendingSignupEmail(token: string): Promise<string | null> {
  const pending = await pendingSignupRepository.findPendingSignupByToken(token);
  return pending?.email ?? null;
}

export type VerifySignupError =
  | "not_found" // 仮登録がない(登録が終わった・やり直した・目印が違う)
  | "too_many_attempts" // 間違えすぎて、このコードはもう使えない
  | "expired" // コードの有効期限が切れた
  | "invalid_code" // コードが違う
  | "email_taken"; // 確認している間に、同じメールアドレスで登録された

/** 認証コードを確かめる。合っていたらユーザーを作り、仮登録を消す */
export async function verifySignup(input: {
  token: string;
  code: string;
}): Promise<{ ok: true; userId: bigint } | { ok: false; reason: VerifySignupError }> {
  const pending = await pendingSignupRepository.findPendingSignupByToken(input.token);
  if (!pending) return { ok: false, reason: "not_found" };
  if (pending.attempts >= MAX_CODE_ATTEMPTS) return { ok: false, reason: "too_many_attempts" };
  if (pending.expiresAt < new Date()) return { ok: false, reason: "expired" };

  if (!codeMatches(input.code, pending.codeHash)) {
    await pendingSignupRepository.incrementAttempts(pending.id);
    return {
      ok: false,
      reason: pending.attempts + 1 >= MAX_CODE_ATTEMPTS ? "too_many_attempts" : "invalid_code",
    };
  }

  // ユーザーを作るのと、仮登録を消すのは、どちらかだけにならないようにまとめて行う
  // (トランザクションの中では id で消す。メールアドレスで消すと、ほかの人の仮登録の追加と
  //  待ち合って(デッドロック)失敗することがあるため)
  const result = await runInTransaction(async (tx) => {
    if (await userRepository.findUserByEmail(pending.email, tx)) {
      return { ok: false, reason: "email_taken" } as const;
    }
    const user = await userRepository.createUser(
      { username: pending.username, email: pending.email, passwordHash: pending.passwordHash },
      tx,
    );
    await pendingSignupRepository.deletePendingSignup(pending.id, tx);
    return { ok: true, userId: user.id } as const;
  });

  // 同じメールアドレスの、ほかの仮登録(もう使えない)も消しておく
  await pendingSignupRepository.deletePendingSignupsByEmail(pending.email);
  return result;
}

/**
 * 認証コードを送り直す(新しいコードにして、間違えた回数を0に戻す)。
 * - 仮登録がなければ not_found
 * - 前に送ってから60秒たっていなければ too_soon(あと何秒かを返す)
 */
export async function resendSignupCode(
  token: string,
): Promise<
  | { ok: true }
  | { ok: false; reason: "not_found" }
  | { ok: false; reason: "mail_failed"; error: unknown }
  | { ok: false; reason: "too_soon"; retryAfterSeconds: number }
> {
  const pending = await pendingSignupRepository.findPendingSignupByToken(token);
  if (!pending) return { ok: false, reason: "not_found" };

  const now = new Date();
  const waitMs = pending.lastSentAt.getTime() + RESEND_INTERVAL_MS - now.getTime();
  if (waitMs > 0) {
    return { ok: false, reason: "too_soon", retryAfterSeconds: Math.ceil(waitMs / 1000) };
  }

  const code = generateCode();
  await pendingSignupRepository.replaceCode(pending.id, {
    codeHash: hashCode(code),
    expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    lastSentAt: now,
  });
  try {
    await sendCodeMail(pending.email, code);
  } catch (error) {
    return { ok: false, reason: "mail_failed", error };
  }
  return { ok: true };
}

/** ログインする。成功したらセッションを作り、トークンを返す */
export async function login(input: {
  email: string;
  password: string;
}): Promise<
  | { ok: true; userId: bigint; token: string; expiresAt: Date }
  | { ok: false; reason: "invalid_credentials" }
> {
  const user = await userRepository.findUserByEmail(input.email);

  // ユーザーが存在しない場合も、パスワードが違う場合も同じ理由にする
  // (区別できてしまうと「このメールアドレスは登録済み」と外部から探れてしまうため)
  if (!user || !(await verifyPassword(user.passwordHash, input.password))) {
    return { ok: false, reason: "invalid_credentials" };
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await sessionRepository.createSession(token, user.id, expiresAt);
  return { ok: true, userId: user.id, token, expiresAt };
}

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
