# web(Next.js)の本番用の箱。リポジトリのルートを context にして作る(compose.yml)。
# 1. build: すべての依存を入れて next build する(output: "standalone")
# 2. runner: 動かすのに要るファイルだけ(.next/standalone)をコピーした、小さな箱にする

FROM node:24-bookworm-slim AS build
WORKDIR /app

# 依存だけ先に入れる(package.json が変わらなければ、次からはここを使い回して速くなる)
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY packages/db/package.json packages/db/
COPY packages/shared/package.json packages/shared/
RUN npm ci

COPY apps/web apps/web
COPY packages/shared packages/shared
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build -w @noname/web

FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

# standalone の中は、リポジトリと同じ形(apps/web/server.js)になっている。
# 画像などの静的なファイル(.next/static・public)は自分でコピーする決まり
COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /app/apps/web/public ./apps/web/public

USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
