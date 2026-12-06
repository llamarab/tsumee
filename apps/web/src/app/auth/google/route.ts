import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { setFlash } from "@/lib/flash";
import {
  codeChallenge,
  GOOGLE_OAUTH_COOKIE,
  GOOGLE_OAUTH_COOKIE_MAX_AGE,
  googleRedirectUri,
  randomUrlSafe,
  type GoogleOAuthState,
} from "@/lib/googleOAuth";
import { getSafeNextPath, withNext } from "@/lib/nextPath";

// Google でログイン(入口)。ログイン画面の「Google でログイン」から来る。
// 確かめ用の値(state・PKCE)を Cookie に入れてから、ブラウザを Google のログイン画面へ移す
export async function GET(request: NextRequest) {
  const next = getSafeNextPath(request.nextUrl.searchParams.get("next"));

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    // キーをまだ設定していないとき(開発中など)
    await setFlash("google-unavailable");
    redirect(withNext("/login", next));
  }

  const saved: GoogleOAuthState = { state: randomUrlSafe(), codeVerifier: randomUrlSafe(), next };
  const cookieStore = await cookies();
  cookieStore.set(GOOGLE_OAUTH_COOKIE, JSON.stringify(saved), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Google から戻ってくるのは、ふつうのページの移動(GET)なので lax で送られる
    sameSite: "lax",
    path: "/auth/google",
    maxAge: GOOGLE_OAUTH_COOKIE_MAX_AGE,
  });

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: googleRedirectUri(request.nextUrl.origin),
    response_type: "code",
    // ログインに要るのは、アカウントの番号・メールアドレス・名前だけ
    scope: "openid email profile",
    state: saved.state,
    code_challenge: codeChallenge(saved.codeVerifier),
    code_challenge_method: "S256",
    // 複数の Google アカウントを使っている人が、どれでログインするか選べるようにする
    prompt: "select_account",
  }).toString();
  redirect(url.toString());
}
