import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME } from "@/lib/constants";

// ログインの手続きの、画面の移り先を決める(サーバーアクション・Route Handler から呼ぶ)

/** API がログインの手続きで返すもの(routes/auth.ts の loginResponse) */
export type LoginResponse =
  | { status: "logged_in"; token: string; expiresAt: string }
  | { status: "needs_username"; loginToken: string };

/** 次の画面の URL(?token=…&next=…) */
export function loginStepPath(path: string, token: string, next: string | null): string {
  const params = new URLSearchParams({ token });
  if (next) params.set("next", next);
  return `${path}?${params.toString()}`;
}

/** セッションの Cookie を保存する(ブラウザが話す相手は web だけなので、Cookie の保存は web が行う) */
export async function setSessionCookie(token: string, expiresAt: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt), // セッションの有効期限(API が決める)と同じにする
  });
}

/**
 * ログインの手続きの続き。
 * - ログインできた → Cookie を保存して、戻り先(なければ /home)へ
 * - 初めての人 → ユーザー名を決める画面へ
 */
export async function continueLogin(data: LoginResponse, next: string | null): Promise<never> {
  if (data.status === "needs_username") {
    redirect(loginStepPath("/login/username", data.loginToken, next));
  }
  await setSessionCookie(data.token, data.expiresAt);
  redirect(next ?? "/home");
}
