import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import { FLASH_COOKIE_NAME, flashCookieOptions } from "@/lib/flashMessages";

// ログインしなくても開けるページ(LP・ログインの各画面・Google でのログイン・利用規約・プライバシーポリシーと、検索エンジン向けの robots.txt)。
// タブとスマホのホーム画面のアイコン(icon.png・apple-icon.png)も、ログイン前の LP で使うので入れる
// (favicon.ico は下の matcher で、はじめから外してある)
const PUBLIC_PATHS = [
  "/",
  "/login",
  "/login/verify",
  "/login/username",
  "/auth/google",
  "/auth/google/callback",
  "/terms",
  "/privacy",
  "/robots.txt",
  "/icon.png",
  "/apple-icon.png",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.includes(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    // 中継口(/api/...)はブラウザの fetch から呼ばれるので、ログインページへ移動させずに 401 を返す
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "ログインしてください" }, { status: 401 });
    }

    // 開こうとしていたページを ?next= に入れておき、ログイン後にそこへ戻す
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname + request.nextUrl.search);
    const response = NextResponse.redirect(loginUrl);
    // ログインが必要なページを開こうとしたときは、ログインページで「ログインしてください」と出す
    // (トップページ "/" は LP としてログインなしで開けるので、ここには来ない)
    response.cookies.set(FLASH_COOKIE_NAME, "login-required", flashCookieOptions);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
