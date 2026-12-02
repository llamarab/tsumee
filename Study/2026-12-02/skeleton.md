# Skeleton(スケルトン)(2026-12-02)

**データを読み込んでいる間に出す「中身の形だけの灰色の仮表示」**。

---

## 見た目

```
読み込み中                    読み込み後
┌──────────────────┐        ┌──────────────────┐
│ ▓▓▓▓▓▓▓▓    ▓▓▓ │   →    │ たろう(作成者)    │
│ ▓▓▓▓▓▓      ▓▓▓ │        │ はなこ      [除名] │
│ ▓▓▓▓▓▓▓     ▓▓▓ │        │ じろう      [除名] │
└──────────────────┘        └──────────────────┘
  ↑ ふわふわ点滅する(animate-pulse)
```

## スピナーとの違い

| | スピナー | Skeleton |
|---|---|---|
| 見た目 | くるくる回るアイコン1つ | これから出る中身と同じ形の灰色の箱 |
| 体感 | 「待たされている」と感じやすい | 「もうすぐ出る」と感じ、待ち時間が短く感じる |
| 表示が切り替わるとき | 中身が急に出て、レイアウトがガタッと動く | 同じ場所・同じ大きさで入れ替わるので、ずれない |
| 向いている場面 | ボタンを押したあとの処理中など | 一覧・カード・プロフィールなど、形が決まっている表示 |

## 書き方(shadcn + React Query)

shadcn の `Skeleton` は、ただの `<div>` に灰色の背景と点滅を付けたもの。

```tsx
// components/ui/skeleton.tsx(npx shadcn@latest add skeleton で追加)
<div className="animate-pulse rounded-md bg-muted" />
```

React Query の `isPending`(まだデータがない間)で切り替える。

```tsx
const { data, isPending, isError } = useQuery({ ... });

if (isPending) return <Skeleton className="h-5 w-32" />; // 本物と同じくらいの大きさにする
if (isError) return <p>読み込めませんでした</p>;
return <p>{data.name}</p>;
```

---

## Noname では？

**2026-12-02 に、メンバー一覧のダイアログで使い始めた**(`MembersDialog.tsx` の `MembersSkeleton`)。

- 名前の箱とボタンの箱を3行並べて、本物の一覧と同じ形にしている
- React Query([react-query.md](../2026-11-29/react-query.md))でブラウザ側で取る(CSR)部分なので、取っている間に出す
- ほかのページは SSR で最初から中身があるので、今は使っていない([ssr-csr.md](ssr-csr.md))
- まだやっていないこと: ページを移動するときの `loading.tsx`(Next.js が読み込み中に自動で出すファイル)はまだない
