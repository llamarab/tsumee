# API(Hono)と、マイグレーション(migrate)の本番用の箱。リポジトリのルートを context にして作る(compose.yml)。
# API は今と同じく tsx で TypeScript のまま動かす(ビルドの手順を増やさないため)。
#
# 1. build:   開発用の依存(prisma の CLI)も入れて、Prisma Client を作る
# 2. migrate: build にそのまま、マイグレーションのコマンドを付けたもの(起動のたびに1回動いて止まる)
# 3. api:     動かすのに要る依存(--omit=dev)と、作った Prisma Client だけを入れた箱。
#             prisma の CLI(DB を画面で見る道具なども付いていて大きい)やテストのファイルは入れない

# ---- 1. build ----
FROM node:24-bookworm-slim AS build
WORKDIR /app

# 依存だけ先に入れる(package.json が変わらなければ、次からはここを使い回して速くなる)。
# web(Next.js)の依存は要らないので、api・db・shared の分だけ入れる
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY packages/db/package.json packages/db/
COPY packages/shared/package.json packages/shared/
RUN npm ci -w @noname/api -w @noname/db -w @noname/shared --include-workspace-root=false \
  && npm cache clean --force

COPY packages packages
COPY apps/api apps/api
# Prisma Client を作る(node_modules/.prisma に入る)。
# DB にはつながないので、接続先はダミーでよい(prisma.config.ts が必須にしている)
RUN DATABASE_URL=mysql://build:build@localhost:3306/build npm run generate -w @noname/db

# ---- 2. migrate ----
FROM build AS migrate
ENV NODE_ENV=production
USER node
CMD ["npm", "run", "migrate:deploy", "-w", "@noname/db"]

# ---- 3. api ----
FROM node:24-bookworm-slim AS api
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY packages/db/package.json packages/db/
COPY packages/shared/package.json packages/shared/
# --omit=dev でも、package-lock.json で devOptional(開発用、本番では任意)の印が付いたものは入ってしまう。
# prisma の CLI(@prisma/client が「あれば使う」としている)がそれで、DB を画面で見る道具なども付いていて大きいので、
# その印が付いたものを消す(本番で動かすのに要るものには付いていない)
RUN npm ci -w @noname/api -w @noname/db -w @noname/shared --include-workspace-root=false --omit=dev \
  && node -e 'const l = require("./package-lock.json").packages; for (const [p, v] of Object.entries(l)) if (v.devOptional && p.startsWith("node_modules/")) require("fs").rmSync(p, { recursive: true, force: true });' \
  && npm cache clean --force

COPY packages packages
COPY apps/api apps/api
COPY --from=build /app/node_modules/.prisma node_modules/.prisma

# S3_BUCKET が無いときに写真を置くフォルダ(compose.yml でボリュームにしている)。
# 箱の中では node ユーザーで動かすので、書き込めるようにしておく
RUN mkdir -p /app/.data && chown node:node /app/.data

ENV NODE_ENV=production
USER node
EXPOSE 4000
CMD ["npm", "run", "start", "-w", "@noname/api"]
