"use client";

import { useEffect, useState } from "react";
import { getOrCreateInviteCode } from "./actions";

export type InviteStatus = "idle" | "working" | "copied" | "failed";

/**
 * 招待リンク(https://〜/join/コード)をコピーする処理。メンバーなら誰でも使える。
 * 招待コードがまだ無いグループでは、最初にコピーするときに作る。
 * status は「コピーしました」などの表示用で、2秒後に idle に戻る。
 */
export function useInviteLink(groupId: number, initialCode: string | null) {
  const [code, setCode] = useState(initialCode);
  const [status, setStatus] = useState<InviteStatus>("idle");

  useEffect(() => {
    if (status !== "copied" && status !== "failed") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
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

  return { status, copy };
}
