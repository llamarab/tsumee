#!/usr/bin/env bash
# 本番の DB を書き出して(mysqldump)、backups/ に gzip で残す。7日より古いものは消す。
# .env に BACKUP_S3_BUCKET があれば、同じものを S3 にも送る(EC2 ごと壊れたときの備え)。
# S3 の古いものは、バケットのライフサイクルのルールで消す(EC2 のロールには消す許可を付けない)。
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

# .env は MAIL_FROM の < などで source できないので、使う行だけを読む
env_value() {
  [ -f .env ] || return 0
  sed -n "s/^$1=//p" .env | tail -n 1 | tr -d "\"' \r"
}
bucket=$(env_value BACKUP_S3_BUCKET)
region=$(env_value AWS_REGION)

if [ -z "${bucket}" ]; then
  echo "BACKUP_S3_BUCKET が空なので、S3 には送りません"
  exit 0
fi

# AWS の公式の箱で送る。--network host は、箱の中から EC2 の IAM ロールを確実に使うため
if ! docker run --rm --network host -v "${PWD}/backups:/backups:ro" amazon/aws-cli \
  s3 cp "/${file}" "s3://${bucket}/db/" --region "${region:-ap-northeast-1}" --no-progress; then
  echo "S3 に送れませんでした(EC2 の ${file} は残っています)" >&2
  exit 1
fi
echo "S3 に送りました: s3://${bucket}/db/${file##*/}"
