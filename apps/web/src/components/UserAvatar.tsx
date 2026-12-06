import type { ComponentProps } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { userAvatarUrl } from "@/lib/avatar";
import { cn } from "@/lib/utils";

/**
 * ユーザーのアイコン。写真があれば写真、なければ名前の頭文字を出す
 * (写真を読み込んでいる間や、読み込めなかったときも頭文字)
 */
export default function UserAvatar({
  userId,
  name,
  avatar,
  fallbackClassName,
  ...props
}: ComponentProps<typeof Avatar> & {
  userId: string | bigint;
  name: string;
  /** 写真の版(写真がなければ null) */
  avatar: string | null;
  /** 頭文字の見た目(文字の大きさ・背景の色) */
  fallbackClassName?: string;
}) {
  return (
    <Avatar {...props}>
      {avatar && <AvatarImage src={userAvatarUrl(userId, avatar)} alt={`${name}のアイコン`} />}
      <AvatarFallback className={cn("bg-avatar text-foreground", fallbackClassName)}>
        {Array.from(name)[0]}
      </AvatarFallback>
    </Avatar>
  );
}
