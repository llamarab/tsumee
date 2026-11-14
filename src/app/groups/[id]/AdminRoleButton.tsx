"use client";

import { useState } from "react";
import { setAdminRole } from "./actions";

// 作成者がメンバーに管理者権限を付与・剥奪するボタン。
// isAdmin が true なら「管理者を外す」、false なら「管理者にする」として動く
export default function AdminRoleButton({
  groupId,
  userId,
  username,
  isAdmin,
}: {
  groupId: number;
  userId: string;
  username: string;
  isAdmin: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <span className="ml-2">
      <button onClick={() => setIsOpen(true)} className="text-sm">
        {isAdmin ? "管理者を外す" : "管理者にする"}
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg max-w-100 w-[90%]">
            {isAdmin ? (
              <>
                <h3>「{username}」さんを管理者から外しますか?</h3>
                <p className="text-sm">一般メンバーに戻ります。</p>
              </>
            ) : (
              <>
                <h3>「{username}」さんを管理者にしますか?</h3>
                <p className="text-sm">
                  グループの編集、メンバーの除名、招待コードの発行、グループ内の投稿の編集・削除ができるようになります。
                </p>
              </>
            )}
            <form
              // 処理が終わったらポップアップを閉じる(閉じないと切り替え後の文面で開いたままになる)
              action={async (formData) => {
                await setAdminRole(formData);
                setIsOpen(false);
              }}
            >
              <input type="hidden" name="groupId" value={groupId} />
              <input type="hidden" name="userId" value={userId} />
              <input type="hidden" name="role" value={isAdmin ? "member" : "admin"} />
              <div className="mt-3 flex gap-2">
                <button type="submit">{isAdmin ? "外す" : "管理者にする"}</button>
                <button type="button" onClick={() => setIsOpen(false)}>
                  キャンセル
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </span>
  );
}
