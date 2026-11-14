"use client";

import { useState } from "react";
import { createInviteCode } from "./actions";

export default function RegenerateInviteButton({ groupId }: { groupId: number }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        作り直す
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg max-w-100 w-[90%]">
            <h3>招待コードを作り直しますか?</h3>
            <p className="text-sm">
              いまのコードは使えなくなります。すでにコードを渡した相手がまだ参加していない場合は、
              新しいコードを渡し直す必要があります。
            </p>
            <form
              // 作り直しが終わってからポップアップを閉じる
              // (送信と同時に閉じるとフォームが消え、処理が中断されるおそれがあるため)
              action={async (formData) => {
                await createInviteCode(formData);
                setIsOpen(false);
              }}
            >
              <input type="hidden" name="groupId" value={groupId} />
              <div className="mt-3 flex gap-2">
                <button type="submit" className="text-red-600">
                  作り直す
                </button>
                <button type="button" onClick={() => setIsOpen(false)}>
                  キャンセル
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
