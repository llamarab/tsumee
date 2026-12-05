import crypto from "node:crypto";
import type { User } from "@noname/db";
import { hashPassword, verifyPassword } from "../password";
import * as sessionRepository from "../repositories/sessionRepository";
import * as userRepository from "../repositories/userRepository";

// 登録・ログイン・ログアウト・セッションの処理の中身(Service)。HTTP のこと(Cookie など)は知らない

// ログインの有効期間(30日)
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30;

/** アカウントを登録する。同じメールアドレスがあれば email_taken */
export async function signup(input: {
  username: string;
  email: string;
  password: string;
}): Promise<{ ok: true; userId: bigint } | { ok: false; reason: "email_taken" }> {
  const existing = await userRepository.findUserByEmail(input.email);
  if (existing) return { ok: false, reason: "email_taken" };

  const passwordHash = await hashPassword(input.password);
  const user = await userRepository.createUser({
    username: input.username,
    email: input.email,
    passwordHash,
  });
  return { ok: true, userId: user.id };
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
