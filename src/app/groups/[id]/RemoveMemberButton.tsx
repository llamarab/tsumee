"use client";

import { removeMember } from "./actions";

export default function RemoveMemberButton({
  groupId,
  userId,
  username,
}: {
  groupId: number;
  userId: string;
  username: string;
}) {
  return (
    <form
      action={removeMember}
      // confirm() はブラウザでしか動かないため、このボタンだけクライアントコンポーネントにしている
      onSubmit={(e) => {
        if (!confirm(`${username}さんをグループから除名しますか?`)) {
          e.preventDefault();
        }
      }}
      className="inline ml-2"
    >
      <input type="hidden" name="groupId" value={groupId} />
      <input type="hidden" name="userId" value={userId} />
      <button type="submit" className="text-red-600 text-sm">
        除名
      </button>
    </form>
  );
}
