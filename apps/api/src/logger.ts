import winston from "winston";

// API のログ。どこからでも logger.info(...) / logger.warn(...) / logger.error(...) で出す。
//
// - 開発中: 人が読みやすい1行(色付き)
//     12:30:01 info  GET /posts 200 12ms userId=3 requestId=8f2c…
// - 本番(NODE_ENV=production): 1行1つの JSON。あとで検索・集計しやすい
//     {"level":"info","message":"GET /posts 200 12ms","userId":"3","requestId":"8f2c…","timestamp":"…"}
// - テスト(Vitest)のときは出さない(テストの結果が見づらくならないように)
//
// 書き出し先は標準出力だけ。Docker では docker compose logs で見る。
// パスワード・Cookie・リクエストの本文・メールアドレスは出さないこと
const isProduction = process.env.NODE_ENV === "production";

// リクエストのログで、message("GET /posts 200 12ms")に入っている項目。開発中の形では後ろに並べない
const IN_MESSAGE = new Set(["method", "path", "status", "ms"]);

// 開発中の1行の形。message のあとに、ほかの項目を key=value で並べ、エラーならスタックを次の行に出す
const devFormat = winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
  const fields = Object.entries(meta)
    .filter(([key, value]) => value !== undefined && !IN_MESSAGE.has(key))
    .map(([key, value]) => `${key}=${String(value)}`)
    .join(" ");
  return [
    `${String(timestamp)} ${level} ${String(message)}`,
    fields,
    stack ? `\n${String(stack)}` : "",
  ]
    .filter(Boolean)
    .join(" ");
});

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL ?? "info",
  silent: !!process.env.VITEST,
  format: isProduction
    ? winston.format.combine(winston.format.timestamp(), winston.format.json())
    : winston.format.combine(
        winston.format.timestamp({ format: "HH:mm:ss" }),
        winston.format.colorize(),
        devFormat,
      ),
  transports: [new winston.transports.Console()],
});
