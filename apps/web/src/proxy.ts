import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/constants";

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
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
