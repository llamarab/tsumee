# Noname

グループの中だけで記事を共有するクローズドブログ。

## 構成(npm workspaces のモノレポ)

```
apps/web/         画面(Next.js)。DB には触らず、API を呼ぶ
apps/api/         API(Hono)。web のサーバーからだけ呼ぶ
packages/db/      Prisma(schema、migrations、Client)。api だけが使う
packages/shared/  web と api で共通のもの(zod のルール、文字数の上限など)
scripts/          開発用のスクリプト
```

`.env` はルートに1つだけ置く。ルートの npm スクリプトが読み込んでから、各アプリを起動する。

## よく使うコマンド(ルートで実行)

| コマンド | 内容 |
|---|---|
| `npm run dev` | web(3000)と api(4000)を同時に起動(DB はラズパイ) |
| `npm run dev:local` | 外で作業するとき。ローカルの DB で起動 |
| `npm run db:local:sync` | ラズパイの DB の内容をローカルにコピー |
| `npm run db:generate` | Prisma Client を作り直す(schema を変えたとき) |
| `npm run db:migrate` | マイグレーションを作って適用する |
| `npm test` | テスト |
| `npm run lint` / `npm run typecheck` | lint / 型チェック |
