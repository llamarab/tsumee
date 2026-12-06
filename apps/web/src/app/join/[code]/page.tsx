import { pageTitleText } from "@/lib/textStyles";
import { getCurrentUser } from "@/lib/session";
import { api } from "@/lib/api";
import { redirect, notFound } from "next/navigation";
import { parseParam, inviteCodeParam } from "@noname/shared/validation";
import { joinGroup } from "./actions";
import { Button } from "@/components/ui/button";
import PageContainer from "@/components/PageContainer";
import { withNext } from "@/lib/nextPath";

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  // 招待コードの形がおかしければ、DB に問い合わせずに「見つかりません」にする
  if (parseParam(inviteCodeParam, code) === null) {
    notFound();
  }

  // Cookieはあるがセッションが切れている場合はproxyを通過してここに来るので、
  // ここでも戻り先を付けてログイン画面へ送る
  const user = await getCurrentUser();
  if (!user) {
    redirect(withNext("/login", `/join/${encodeURIComponent(code)}`));
  }

  // 招待コードが使えるかどうかは API が調べる
  const res = await api(`/invites/${code}`);
  if (res.status === 404) {
    notFound();
  }
  if (!res.ok) {
    throw new Error(`招待コードを確認できませんでした(${res.status})`);
  }
  const invite = (await res.json()) as {
    groupId: number;
    groupName: string;
    description: string | null;
    status: "ok" | "expired" | "limit" | "member";
  };

  if (invite.status === "expired") {
    return (
      <PageContainer size="narrow">
        <p>この招待コードは有効期限が切れています</p>
      </PageContainer>
    );
  }

  if (invite.status === "limit") {
    return (
      <PageContainer size="narrow">
        <p>この招待コードは使用回数の上限に達しています</p>
      </PageContainer>
    );
  }

  // もう参加しているなら、そのままグループのページへ
  if (invite.status === "member") {
    redirect(`/groups/${invite.groupId}`);
  }

  return (
    <PageContainer size="narrow">
      <h1 className={pageTitleText}>{invite.groupName}に参加しますか?</h1>
      <p className="mt-2">{invite.description}</p>
      <form action={joinGroup}>
        <input type="hidden" name="code" value={code} />
        <Button type="submit">参加する</Button>
      </form>
    </PageContainer>
  );
}
