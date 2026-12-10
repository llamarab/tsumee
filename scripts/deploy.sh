#!/usr/bin/env bash
# 本番のアプリを、今のフォルダのコードで作り直す。EC2 の中で動かす。
# CD(.github/workflows/deploy.yml)が、テスト済みのコミットに合わせてから、これを呼ぶ。
# 手で出すときは README の「本番」を参照
set -euo pipefail

cd "$(dirname "$0")/.."
echo "デプロイ: $(git log -1 --format='%h %s')"

# 箱を作り直す。ビルドの間は古い箱が動き続け、できたものから入れ替わる。
# migrate が失敗したら api は起動せず、ここでエラーになる
docker compose up -d --build --remove-orphans

# api が healthy(/health に答える)になり、web が動いているかを確かめる(最大 60 秒)
for _ in $(seq 1 30); do
  api_health=$(docker inspect -f '{{.State.Health.Status}}' "$(docker compose ps -q api)")
  web_running=$(docker inspect -f '{{.State.Running}}' "$(docker compose ps -q web)")
  if [ "${api_health}" = "healthy" ] && [ "${web_running}" = "true" ]; then
    # 使われなくなった古い箱(イメージ)を消して、ディスクを空ける
    docker image prune -f
    docker compose ps
    echo "デプロイしました"
    exit 0
  fi
  sleep 2
done

docker compose ps -a
echo "api か web が起動しませんでした(docker compose logs api / web を見てください)" >&2
exit 1
