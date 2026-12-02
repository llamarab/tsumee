import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import { FLASH_COOKIE_NAME, flashCookieOptions } from "@/lib/flashMessages";

const PUBLIC_PATHS = ["/login", "/signup"];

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
    // (トップページ "/" はログイン後の既定の行き先と同じなので付けない)
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname + request.nextUrl.search);
    }
    const response = NextResponse.redirect(loginUrl);
    // ログインが必要なページを開こうとしたときは、ログインページで「ログインしてください」と出す
    // (トップページ "/" はふつうの入口なので出さない)
    if (pathname !== "/") {
      response.cookies.set(FLASH_COOKIE_NAME, "login-required", flashCookieOptions);
    }
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
