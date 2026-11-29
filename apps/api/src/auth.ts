import { getCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";
import { prisma, type User } from "@noname/db";
import { SESSION_COOKIE_NAME, sessionTokenSchema } from "@noname/shared/session";

// ログイン中のユーザーを、ルートの中で c.get("user") で取り出せるようにする
export type AuthEnv = {
  Variables: {
    user: User;
  };
};

// Cookie のセッションから、ログイン中のユーザーを探す。見つからなければ null
export async function findUserBySession(token: string | undefined): Promise<User | null> {
  // 形がおかしいトークンは、DB に問い合わせずに「ログインしていない」扱いにする
  const parsed = sessionTokenSchema.safeParse(token);
  if (!parsed.success) return null;

  const session = await prisma.session.findUnique({
    where: { id: parsed.data },
    include: { user: true },
  });
  if (!session) return null;

  if (session.expiresAt < new Date()) {
    // 期限切れのセッションは掃除しておく(同時に消されていてもエラーにしない)
    await prisma.session.deleteMany({ where: { id: parsed.data } });
    return null;
  }

  return session.user;
}

// ログインが必要なルートに付ける。ログインしていなければ 401 を返す
export const requireLogin = createMiddleware<AuthEnv>(async (c, next) => {
  const user = await findUserBySession(getCookie(c, SESSION_COOKIE_NAME));
  if (!user) {
    return c.json({ error: "ログインしてください" }, 401);
  }
  c.set("user", user);
  await next();
});
