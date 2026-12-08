"use client";

import { useRef, useState, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Camera01Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";
import { LIMITS } from "@noname/shared/limits";
import AvatarCropDialog from "@/components/AvatarCropDialog";
import type { AvatarResult } from "@/lib/avatarUpload";

/**
 * 押すと写真を選べるアイコン(自分のアイコン・グループのアイコンで共通)。
 * 選んだら切り取りの画面(AvatarCropDialog)を開き、保存したら
 * - upload があれば、すぐ送る(自分のアイコン・グループの編集)
 * - onPicked があれば、切り取った画像を渡すだけ(グループの作成。作ったあとに送る)
 * 右下のカメラの印で、押せることが分かるようにする
 */
export function AvatarPicker({
  label,
  children,
  ...props
}: {
  /** ボタンの名前(読み上げ・マウスを乗せたときの説明) */
  label: string;
  /** 今のアイコン */
  children: ReactNode;
} & (
  | {
      /** 切り取った画像(formData の avatar)を送るサーバーアクション */
      upload: (formData: FormData) => Promise<AvatarResult>;
    }
  | {
      /** 切り取った画像を受け取る */
      onPicked: (image: Blob) => void;
    }
)) {
  const inputRef = useRef<HTMLInputElement>(null);
  // 切り取りの画面に出す写真(ブラウザの中だけの URL)。null なら閉じている
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    if (file.size > LIMITS.avatarSourceBytes) {
      toast.error("写真が大きすぎます(10MB まで)");
      return;
    }
    const url = URL.createObjectURL(file);
    // ブラウザが読めない画像(パソコンの HEIC など)は、切り取りの画面を開く前に知らせる
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
    } catch {
      URL.revokeObjectURL(url);
      toast.error("この画像は読み込めませんでした。JPEG・PNG・WebP の画像を選んでください");
      return;
    }
    setImageUrl(url);
  }

  function close() {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(null);
  }

  async function save(image: Blob) {
    if ("onPicked" in props) {
      props.onPicked(image);
      return true;
    }
    const formData = new FormData();
    formData.set("avatar", image);
    const result = await props.upload(formData);
    if (!result.ok) {
      toast.error(result.message);
      return false;
    }
    toast.success(result.message);
    return true;
  }

  return (
    <>
      <button
        type="button"
        aria-label={label}
        title={label}
        className="group/pick relative shrink-0 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        onClick={() => inputRef.current?.click()}
      >
        {children}
        <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors group-hover/pick:text-foreground">
          <HugeiconsIcon icon={Camera01Icon} className="size-3" />
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        data-testid="avatar-file"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          // 同じ写真をもう一度選んでも、選び直したことになるように空に戻す
          e.target.value = "";
        }}
      />
      <AvatarCropDialog imageUrl={imageUrl} onClose={close} onSave={save} />
    </>
  );
}
