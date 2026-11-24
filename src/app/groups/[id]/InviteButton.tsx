"use client";

import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon, UserAdd01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { getOrCreateInviteCode } from "./actions";

type Status = "idle" | "working" | "copied" | "failed";

/**
 * 「招待」ボタン(管理者だけ)。押すと招待リンク(https://〜/join/コード)をコピーする。
 * 招待コードがまだ無いグループでは、最初に押したときに作る。
 */
export default function InviteButton({
  groupId,
  initialCode,
}: {
  groupId: number;
  /** 既にある招待コード。無ければ null */
  initialCode: string | null;
}) {
  const [code, setCode] = useState(initialCode);
  const [status, setStatus] = useState<Status>("idle");

  // 「コピーしました」などの表示を2秒後に元に戻す
  useEffect(() => {
    if (status !== "copied" && status !== "failed") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleClick() {
    let inviteCode = code;
    if (!inviteCode) {
      setStatus("working");
      const result = await getOrCreateInviteCode(groupId);
      if (!result.code) {
        setStatus("failed");
        return;
      }
      inviteCode = result.code;
      setCode(inviteCode);
    }

    // リンクのドメインは、今開いているページと同じものを使う
    // (サーバー側では実際にアクセスされたドメインがわからないため、ブラウザ側で組み立てる)
    const link = `${window.location.origin}/join/${encodeURIComponent(inviteCode)}`;

    try {
      // navigator.clipboard は https か localhost でしか使えない
      await navigator.clipboard.writeText(link);
      setStatus("copied");
    } catch {
      // コードを作った直後は、ブラウザによってはコピーが拒否されることがある。
      // その場合もコードはもう作られているので、もう一度押せばコピーできる
      setStatus("failed");
    }
  }

  return (
    // 文字が変わっても幅が変わらないよう、最小幅を決めておく
    <Button
      type="button"
      variant="outline"
      onClick={handleClick}
      disabled={status === "working"}
      className="min-w-48"
      aria-live="polite"
    >
      <HugeiconsIcon icon={status === "copied" ? Tick02Icon : UserAdd01Icon} />
      {status === "copied"
        ? "招待リンクをコピーしました"
        : status === "failed"
          ? "コピーできませんでした"
          : "招待リンクをコピー"}
    </Button>
  );
}
