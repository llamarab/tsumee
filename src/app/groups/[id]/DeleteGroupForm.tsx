"use client";

import { useState, useActionState } from "react";
import { deleteGroup, DeleteGroupState } from "./actions";

const initialState: DeleteGroupState = {};

export default function DeleteGroupForm({
  groupId,
  groupName,
}: {
  groupId: number;
  groupName: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction] = useActionState(deleteGroup, initialState);

  return (
    <div className="mt-5">
      <button onClick={() => setIsOpen(true)} className="text-red-600">
        グループを削除する
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg max-w-[400px] w-[90%]">
            <h3>本当に「{groupName}」を削除しますか?</h3>
            <p className="text-red-600">
              この操作は取り消せません。メンバー・投稿・招待コードもすべて削除されます。
            </p>
            <form action={formAction}>
              <input type="hidden" name="groupId" value={groupId} />
              <label htmlFor="confirmName">
                確認のため、グループ名「{groupName}」を入力してください
              </label>
              <br />
              <input type="text" id="confirmName" name="confirmName" />
              {state.error && <p className="text-red-600">{state.error}</p>}
              <div className="mt-3 flex gap-2">
                <button type="submit" className="text-red-600">
                  削除する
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
