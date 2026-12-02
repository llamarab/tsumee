"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiGet } from "@/lib/apiClient";
import type { GroupDetail } from "@/lib/groups";

// メンバー一覧のダイアログで使うカスタムフック(React Query)

/** キャッシュの名前(キー)。取り直すときもこの名前で指定する */
export const groupQueryKey = (groupId: number) => ["groups", groupId] as const;

/**
 * グループのメンバー一覧をブラウザ側で取る。
 * enabled が true になったとき(ダイアログを開いたとき)に初めて取りに行く
 */
export function useGroupMembers(groupId: number, enabled: boolean) {
  return useQuery({
    queryKey: groupQueryKey(groupId),
    queryFn: () => apiGet<GroupDetail>(`/groups/${groupId}`),
    // グループの詳細のうち、メンバーだけを使う
    select: (group) => group.members,
    enabled,
  });
}

type ActionResult = { error?: string };

/**
 * メンバーを変える操作(除名・管理者の切り替え)を useMutation で包む。
 * 操作そのものは今までどおりサーバーアクションが行い(ページやサイドバーもそちらで更新される)、
 * 成功したらメンバー一覧のキャッシュを捨てて取り直し、successMessage をトーストで出す。
 * (ページを移動しない操作なので、フラッシュメッセージではなくここで直接出す)
 *
 * 戻り値はそのまま確認ダイアログ(useConfirm)の action に渡せる形({ error } を返す)にしている
 */
export function useMemberAction(
  groupId: number,
  action: (formData: FormData) => Promise<ActionResult>,
  successMessage: string,
) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const result = await action(formData);
      if (result.error) {
        throw new Error(result.error);
      }
    },
    onSuccess: () => {
      toast.success(successMessage);
      return queryClient.invalidateQueries({ queryKey: groupQueryKey(groupId) });
    },
  });

  return async (formData: FormData): Promise<ActionResult> => {
    try {
      await mutation.mutateAsync(formData);
      return {};
    } catch (e) {
      return { error: e instanceof Error ? e.message : "エラーが発生しました" };
    }
  };
}
