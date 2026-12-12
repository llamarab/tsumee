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
| `npm test` | 単体テスト |
| `npm run test:e2e` | E2E テスト(下を参照) |
| `npm run lint` / `npm run typecheck` | lint / 型チェック |

### E2E テスト

本物のブラウザ(Chromium)で、ログインや投稿などの画面を操作して確かめる(Playwright)。push すると CI でも動き、失敗するとデプロイされない。

| | 手元 | CI(GitHub Actions) |
|---|---|---|
| DB | ローカルの MySQL の `noname_e2e`(接続先は `.env.db-local`) | その場で立ち上げる MariaDB(本番と同じ) |
| メール | ローカルの Mailpit | その場で立ち上げる Mailpit |

CI で失敗したら、レポートと操作の記録をダウンロードして見る(7日で消える)。

```sh
gh run download <実行の ID> -n e2e-report -D e2e-report
npx playwright show-report e2e-report/playwright-report
```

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
| `git fetch origin release && git checkout -B release origin/release && ./scripts/deploy.sh` | 手でデプロイする(ふだんは下の CD に任せる。マイグレーションも動く) |
| `docker compose ps` | 動いているかを見る(migrate は Exited (0) なら正常) |
| `docker compose logs -f api` | API のログを見る(web・caddy・db も同じ) |
| `./scripts/backup-db.sh` | DB を `backups/` に書き出し、S3 にも送る(どちらも7日分を残す) |

### DB のバックアップ

cron で毎日動かす(`crontab -e` で次の1行を足す)。

```
0 4 * * * cd $HOME/noname && ./scripts/backup-db.sh >> backups/backup.log 2>&1
```

`.env` の `BACKUP_S3_BUCKET` にバケット名を入れると、S3 の `db/` にも送る。最初に一度だけ、AWS に次を用意する。

| どこ | 用意するもの |
|---|---|
| S3 → バケット | アイコンとは別の、バックアップ専用のバケット。パブリックアクセスはすべてブロック |
| S3 → バケットの「管理」 | ライフサイクルのルール。`db/` のファイルを、作ってから7日で消す(プライバシーポリシーの「最大で1週間ほど」に合わせる) |
| IAM → EC2 のロール | `arn:aws:s3:::<バケット名>/db/*` への `s3:PutObject` だけ(EC2 からは読むことも消すこともできない) |

#### バックアップから戻す

**今の DB の中身は、バックアップの時点のものに置き換わる。** 動いている DB に戻すときは、先に `./scripts/backup-db.sh` で今の状態も残しておく。

1. EC2 の `backups/` のファイルを使う。EC2 ごと失ったときは、AWS の画面で S3 からダウンロードし、新しい EC2 の `backups/` に置く
2. EC2 のリポジトリのフォルダで、次を実行する(`file` は戻すファイルに変える)

```sh
file=backups/db-YYYYMMDD-HHMMSS.sql.gz
gzip -t "$file"                     # ファイルが壊れていないかを見る
docker compose up -d --wait db      # DB だけを動かす
docker compose stop caddy web api   # 戻している間に書き込まれないように止める
# DB を空にしてから戻す(バックアップより後にできたテーブルが残ると、マイグレーションがぶつかるため)
docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" -e "DROP DATABASE \`$MARIADB_DATABASE\`; CREATE DATABASE \`$MARIADB_DATABASE\`"'
gunzip -c "$file" | docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" "$MARIADB_DATABASE"'
docker compose up -d                # 全部を動かす(足りないマイグレーションもここで動く)
```

### デプロイ(CD)

`release` ブランチに push すると、GitHub Actions(`.github/workflows/deploy.yml`)が次の順に動く。

1. CI と同じチェック(書式・lint・型・テスト)
2. OIDC で AWS にログインし、デプロイ用の IAM ロールを借りる
3. SSM(Run Command)で EC2 に、テストしたコミットに合わせて `scripts/deploy.sh` を動かすよう頼む
4. 終わるまで待ち、結果(EC2 の出力の最後)を Actions の画面に出す

```sh
git push origin main:release   # main の今の状態を本番に出す
```

最初に一度だけ、AWS と GitHub に次を用意する。

| どこ | 用意するもの |
|---|---|
| IAM → ID プロバイダ | OpenID Connect。URL `https://token.actions.githubusercontent.com`、対象者 `sts.amazonaws.com` |
| IAM → ロール | デプロイ用のロール。信頼するのは `repo:llamarab@212984579/Noname@1354441136:ref:refs/heads/release` だけ(GitHub は名前の後ろに、アカウントとリポジトリの変わらない番号を付けて名乗る)。許可は本番の EC2 への `ssm:SendCommand`(`AWS-RunShellScript`)と `ssm:GetCommandInvocation` だけ |
| EC2 | SSM につながっていること(Systems Manager の「フリートマネージャー」に出る)。EC2 のロールに `AmazonSSMManagedInstanceCore` |
| GitHub → Settings → Secrets and variables → Actions → Variables | `AWS_DEPLOY_ROLE_ARN`(上のロールの ARN)と `EC2_INSTANCE_ID`(`i-...`) |
