// ルートの .env を環境変数に入れてから、コマンドを実行する。
// モノレポでは web・api・Prisma CLI がそれぞれ別のフォルダで動くので、
// .env をルートの1か所に置き、このスクリプトでまとめて読み込む。
//
// 使い方: node scripts/with-env.mjs [--local] <コマンド> [引数...]
//   --local を付けると、先に .env.db-local(ローカル DB の接続先)を読み込む。
//   loadEnvFile はすでにある値を上書きしないので、ローカル DB の値が優先される
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";

const args = process.argv.slice(2);
if (args[0] === "--local") {
  args.shift();
  process.loadEnvFile(".env.db-local");
}
// CI などでは .env が無く、環境変数が直接渡される
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

const [command, ...rest] = args;
// Windows では npm や concurrently の実体が .cmd ファイルなので、シェル経由でないと起動できない。
// シェルには1本のコマンド文字列で渡す。空白を含む引数("npm run dev -w ..." など)は "" で囲む
const isWindows = process.platform === "win32";
const child = isWindows
  ? spawn([command, ...rest].map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(" "), {
      stdio: "inherit",
      shell: true,
    })
  : spawn(command, rest, { stdio: "inherit" });

// Ctrl+C などを子プロセスに伝える
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
child.on("exit", (code, signal) => {
  process.exit(signal ? 1 : (code ?? 0));
});
