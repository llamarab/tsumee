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
    <div style={{ marginTop: 20 }}>
      <button onClick={() => setIsOpen(true)} style={{ color: "red" }}>
        グループを削除する
      </button>

      {isOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              background: "white",
              padding: 24,
              borderRadius: 8,
              maxWidth: 400,
              width: "90%",
            }}
          >
            <h3>本当に「{groupName}」を削除しますか?</h3>
            <p style={{ color: "red" }}>
              この操作は取り消せません。メンバー・投稿・招待コードもすべて削除されます。
            </p>
            <form action={formAction}>
              <input type="hidden" name="groupId" value={groupId} />
              <label htmlFor="confirmName">
                確認のため、グループ名「{groupName}」を入力してください
              </label>
              <br />
              <input type="text" id="confirmName" name="confirmName" />
              {state.error && <p style={{ color: "red" }}>{state.error}</p>}
              <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                <button type="submit" style={{ color: "red" }}>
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