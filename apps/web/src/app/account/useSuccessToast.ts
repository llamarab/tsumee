import { useEffect } from "react";
import { toast } from "sonner";
import type { AccountFormState } from "./actions";

/** サーバーアクションが成功したら、その文をトーストで出す(成功するたびに出す) */
export function useSuccessToast(state: AccountFormState, onSuccess?: () => void) {
  useEffect(() => {
    if (state.ok) {
      toast.success(state.message);
      onSuccess?.();
    }
    // state が新しくなったとき(アクションが終わるたび)だけ動かす
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
}
