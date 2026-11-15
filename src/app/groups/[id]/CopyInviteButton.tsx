"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type Status = "idle" | "copied" | "failed";

// kind="link" なら招待リンク(https://〜/join/コード)、kind="code" ならコードだけをコピーする
export default function CopyInviteButton({
  code,
  kind,
}: {
  code: string;
  kind: "link" | "code";
}) {
  const [status, setStatus] = useState<Status>("idle");

  // 表示を2秒後に元に戻す
  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleCopy() {
    // リンクのドメインは、今開いているページと同じものを使う
    // (サーバー側では実際にアクセスされたドメインがわからないため、ブラウザ側で組み立てる)
    const text =
      kind === "link"
        ? `${window.location.origin}/join/${encodeURIComponent(code)}`
        : code;

    try {
      // navigator.clipboard は https か localhost でしか使えない
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  const label = kind === "link" ? "リンクをコピー" : "コードをコピー";

  return (
    <Button type="button" variant="outline" onClick={handleCopy}>
      {status === "copied"
        ? "コピーしました"
        : status === "failed"
          ? "コピーできませんでした"
          : label}
    </Button>
  );
}
