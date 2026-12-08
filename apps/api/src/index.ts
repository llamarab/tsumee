import { serve } from "@hono/node-server";
import { app } from "./app";
import { logger } from "./logger";

const port = Number(process.env.API_PORT ?? 4000);

// API は Next.js(web)のサーバーからだけ呼ぶので、外(ほかのパソコン)からはつなげないようにする。
// 127.0.0.1 は「このパソコンの中だけ」という意味。
// 本番(Docker)では web が別の箱から呼ぶので、API_HOST=0.0.0.0 にする(外には compose.yml で出していない)
const hostname = process.env.API_HOST ?? "127.0.0.1";

serve({ fetch: app.fetch, port, hostname }, (info) => {
  logger.info(`API: http://${info.address}:${info.port}`);
});
