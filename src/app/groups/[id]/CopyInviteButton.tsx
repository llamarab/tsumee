"use client";

import { useEffect, useState } from "react";

type Status = "idle" | "copied" | "failed";

export default function CopyInviteButton({ code }: { code: string }) {
  const [status, setStatus] = useState<Status>("idle");

  // 表示を2秒後に元に戻す
  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleCopy() {
    try {
      // navigator.clipboard は https か localhost でしか使えない
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <button type="button" onClick={handleCopy}>
      {status === "copied"
        ? "コピーしました"
        : status === "failed"
          ? "コピーできませんでした"
          : "コードをコピー"}
    </button>
  );
}
