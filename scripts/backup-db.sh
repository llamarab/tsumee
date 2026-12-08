#!/usr/bin/env bash
# 本番の DB を書き出して(mysqldump)、backups/ に gzip で残す。7日より古いものは消す。
# EC2 の cron で毎日動かす(README の「本番」を参照)。
# DB 名とパスワードは、db の箱が持っている環境変数(compose.yml で .env から渡したもの)を使う
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p backups
file="backups/db-$(date +%Y%m%d-%H%M%S).sql.gz"

# 書き出している間も、サイトは止めずに使える(--single-transaction)
docker compose exec -T db sh -c \
  'mariadb-dump -uroot -p"$MARIADB_ROOT_PASSWORD" --single-transaction --routines --triggers "$MARIADB_DATABASE"' \
  | gzip > "${file}"

find backups -name "db-*.sql.gz" -mtime +7 -delete
echo "書き出しました: ${file}"
