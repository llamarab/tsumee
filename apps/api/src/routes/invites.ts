import { Hono } from "hono";
import { inviteCodeParam, parseParam } from "@tsumee/shared/validation";
import { requireLogin, type AuthEnv } from "../auth";
import { getInviteStatus, joinByInvite, type JoinInviteError } from "../services/inviteService";

// 招待コードの API(Controller。すべてログインが必要)。
// ここでは「URL の値のチェック → Service を呼ぶ → 結果を HTTP の形で返す」だけを行う。
// 処理の中身は services/inviteService.ts、DB とのやり取りは repositories/inviteRepository.ts
export const invites = new Hono<AuthEnv>();
invites.use("*", requireLogin);

// 参加できなかった理由ごとの、ステータスコードとエラー文。
// 理由が増えたのにここへ足し忘れると、型のエラーになる
const joinErrors = {
  not_found: { status: 404, message: "無効な招待コードです" },
  expired: { status: 400, message: "この招待コードは有効期限が切れています" },
  limit: { status: 400, message: "この招待コードは使用回数の上限に達しています" },
} as const satisfies Record<JoinInviteError, { status: 400 | 404; message: string }>;

// 参加ページ用:グループ名・説明と、状態(参加できる・期限切れ・上限・もう参加している)
invites.get("/:code", async (c) => {
  const user = c.get("user");
  const code = parseParam(inviteCodeParam, c.req.param("code"));
  if (code === null) return c.json({ error: "見つかりません" }, 404);

  const result = await getInviteStatus(code, user.id);
  if (!result.ok) return c.json({ error: "見つかりません" }, 404);

  return c.json({
    groupId: Number(result.groupId),
    groupName: result.groupName,
    description: result.description,
    status: result.status,
  });
});

// 招待コードで参加する(もう参加していれば何もしない)
invites.post("/:code/join", async (c) => {
  const user = c.get("user");
  const code = parseParam(inviteCodeParam, c.req.param("code"));
  if (code === null) return c.json({ error: joinErrors.not_found.message }, 404);

  const result = await joinByInvite(code, user.id);
  if (!result.ok) {
    const { status, message } = joinErrors[result.reason];
    return c.json({ error: message }, status);
  }

  return c.json({ groupId: Number(result.groupId) });
});
