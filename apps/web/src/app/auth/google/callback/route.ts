import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { api } from "@/lib/api";
import { setFlash } from "@/lib/flash";
import type { FlashKey } from "@/lib/flashMessages";
import { GOOGLE_OAUTH_COOKIE, googleRedirectUri, type GoogleOAuthState } from "@/lib/googleOAuth";
import { continueLogin, type LoginResponse } from "@/lib/loginFlow";
import { getSafeNextPath, withNext } from "@/lib/nextPath";

// Google でログイン(戻り先)。Google のログインが済むと、Google がブラウザをここへ戻す(?code=&state=)。
// 入口で Cookie に入れた値と照らし合わせてから、コードを API に渡してログインを済ませる
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const cookieStore = await cookies();
  const saved = readSaved(cookieStore.get(GOOGLE_OAUTH_COOKIE)?.value);
  // 1回しか使わないので、すぐ消す
  cookieStore.delete({ name: GOOGLE_OAUTH_COOKIE, path: "/auth/google" });
  const next = saved?.next ?? null;

  /** ログイン画面に戻して、理由をトーストで出す */
  async function backToLogin(key: FlashKey): Promise<never> {
    await setFlash(key);
    redirect(withNext("/login", next));
  }

  // Google の画面で「キャンセル」したときなど
  if (params.get("error")) await backToLogin("google-cancelled");

  // state が入口で作ったものと違えば、ほかのサイトから仕向けられた可能性があるので受け付けない
  const code = params.get("code");
  if (!saved || !code || params.get("state") !== saved.state) await backToLogin("google-failed");

  const res = await api("/auth/google", {
    method: "POST",
    body: {
      code,
      codeVerifier: saved!.codeVerifier,
      redirectUri: googleRedirectUri(request.nextUrl.origin),
    },
  });
  if (!res.ok) {
    await backToLogin(
      res.status === 403
        ? "google-unverified"
        : res.status === 409
          ? "google-mismatch"
          : "google-failed",
    );
  }
  return continueLogin((await res.json()) as LoginResponse, next);
}

/** Cookie の中身を読む(壊れていたら null) */
function readSaved(value: string | undefined): GoogleOAuthState | null {
  if (!value) return null;
  try {
    const data = JSON.parse(value) as Partial<GoogleOAuthState>;
    if (typeof data.state !== "string" || typeof data.codeVerifier !== "string") return null;
    return {
      state: data.state,
      codeVerifier: data.codeVerifier,
      next: getSafeNextPath(data.next),
    };
  } catch {
    return null;
  }
}
