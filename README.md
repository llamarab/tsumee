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

## 本番(EC2 + Docker Compose)

`compose.yml` で、次の5つを1台の EC2 で動かす。外から受けるのは caddy だけ(80・443 番)。

```
ブラウザ → caddy(HTTPS) → web(Next.js) → api(Hono) → db(MariaDB)
                                       migrate(起動のたびに1回、マイグレーションして止まる)
```

アイコンの写真は S3 に置く(`.env` の `S3_BUCKET`)。EC2 に S3 を読み書きできる IAM ロールを付けておく。

### はじめて動かすとき

```sh
git clone https://github.com/llamarab/Noname.git noname && cd noname
cp .env.production.example .env   # 値を入れる(説明は .env.production.example の中)
docker compose up -d --build
```

### よく使うコマンド(EC2 のリポジトリのフォルダで実行)

| コマンド | 内容 |
|---|---|
| `git pull && docker compose up -d --build` | 新しいコードにする(マイグレーションも動く) |
| `docker compose ps` | 動いているかを見る(migrate は Exited (0) なら正常) |
| `docker compose logs -f api` | API のログを見る(web・caddy・db も同じ) |
| `./scripts/backup-db.sh` | DB を `backups/` に書き出す(7日分を残す) |

DB のバックアップは cron で毎日動かす(`crontab -e` で次の1行を足す)。

```
0 4 * * * cd $HOME/noname && ./scripts/backup-db.sh >> backups/backup.log 2>&1
```
