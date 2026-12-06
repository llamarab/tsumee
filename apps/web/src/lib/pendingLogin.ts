import { loginTokenSchema } from "@noname/shared/validation";
import { api } from "@/lib/api";

/** ログインの手続きの中身(API の GET /auth/login/:token) */
export type PendingLogin = {
  email: string;
  step: "code" | "username";
  suggestedName: string | null;
};

/**
 * URL の ?token= から、ログインの手続きを調べる。
 * 目印がおかしい・見つからない(終わった・やり直した・期限切れ)なら null
 */
export async function findPendingLogin(
  token: unknown,
): Promise<{ token: string; pending: PendingLogin } | null> {
  const parsed = loginTokenSchema.safeParse(token);
  if (!parsed.success) return null;
  const res = await api(`/auth/login/${parsed.data}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`ログインの手続きを取得できませんでした(${res.status})`);
  return { token: parsed.data, pending: (await res.json()) as PendingLogin };
}
