"use client";

import { useState } from "react";
import { leaveGroup } from "./actions";

export default function LeaveGroupButton({
  groupId,
  groupName,
}: {
  groupId: number;
  groupName: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="mt-5">
      <button onClick={() => setIsOpen(true)}>このグループを抜ける</button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg max-w-100 w-[90%]">
            <h3>「{groupName}」から抜けますか?</h3>
            <p className="text-sm">
              あなたがこのグループに投稿した記事は、このグループから外れます。
              他のグループにも公開している記事は、そちらでは引き続き公開されます。
              どこにも公開されていない記事は、あなただけが見られる非公開の投稿になります。
            </p>
            <form action={leaveGroup}>
              <input type="hidden" name="groupId" value={groupId} />
              <div className="mt-3 flex gap-2">
                <button type="submit" className="text-red-600">
                  抜ける
                </button>
                <button type="button" onClick={() => setIsOpen(false)}>
                  キャンセル
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
