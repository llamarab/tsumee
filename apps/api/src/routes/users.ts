import { Hono } from "hono";
import { parseParam, userIdParam } from "@noname/shared/validation";
import { requireLogin, type AuthEnv } from "../auth";
import { avatarImageHeaders } from "../http";
import { getUserAvatarImage } from "../services/avatarService";

// ほかのユーザーについての API(すべてログインが必要)。今はアイコンの画像だけ
export const users = new Hono<AuthEnv>();
users.use("*", requireLogin);

const NOT_FOUND = { error: "見つかりません" };

// ユーザーのアイコンの画像。見られるのは、本人と、同じグループに入っている人だけ。
// 見られない・写真がないときは、どちらも 404 にする(写真があるかどうかを知られないように)
users.get("/:id/avatar", async (c) => {
  const userId = parseParam(userIdParam, c.req.param("id"));
  if (userId === null) return c.json(NOT_FOUND, 404);

  const image = await getUserAvatarImage(c.get("user").id, userId);
  if (!image) return c.json(NOT_FOUND, 404);

  return c.body(new Uint8Array(image), 200, avatarImageHeaders);
});
