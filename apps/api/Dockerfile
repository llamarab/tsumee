# API(Hono)の本番用の箱。リポジトリのルートを context にして作る(compose.yml)。
# マイグレーション(compose.yml の migrate)も、この箱で動かす。
# API は今と同じく tsx で TypeScript のまま動かす(ビルドの手順を増やさないため)

FROM node:24-bookworm-slim
WORKDIR /app

# 依存だけ先に入れる。web(Next.js)の依存は要らないので、api・db・shared の分だけ入れる。
# tsx(API を動かす)と prisma(マイグレーション)は devDependencies なので、それも入れる
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY packages/db/package.json packages/db/
COPY packages/shared/package.json packages/shared/
RUN npm ci -w @noname/api -w @noname/db -w @noname/shared --include-workspace-root=false \
  && npm cache clean --force

COPY packages packages
COPY apps/api apps/api
# Prisma Client を作る。DB にはつながないので、接続先はダミーでよい(prisma.config.ts が必須にしている)
RUN DATABASE_URL=mysql://build:build@localhost:3306/build npm run generate -w @noname/db

# S3_BUCKET が無いときに写真を置くフォルダ(compose.yml でボリュームにしている)。
# 箱の中では node ユーザーで動かすので、書き込めるようにしておく
RUN mkdir -p /app/.data && chown node:node /app/.data

ENV NODE_ENV=production
USER node
EXPOSE 4000
CMD ["npm", "run", "start", "-w", "@noname/api"]
