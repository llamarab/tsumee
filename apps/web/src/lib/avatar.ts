// アイコンの写真の URL。ブラウザは API と直接は話さないので、web の中継口(/api/...)を通して読む。
// ?v= に写真の版を入れる。写真を変えると URL も変わるので、ブラウザが古い写真を出し続けない

export function groupAvatarUrl(groupId: number, version: string): string {
  return `/api/groups/${groupId}/avatar?v=${encodeURIComponent(version)}`;
}

export function userAvatarUrl(userId: string | bigint, version: string): string {
  return `/api/users/${userId}/avatar?v=${encodeURIComponent(version)}`;
}
