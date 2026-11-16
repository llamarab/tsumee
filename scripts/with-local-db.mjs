// .env.db-local の値（ローカル DB の接続先）を環境変数に入れてから、コマンドを実行する。
// 先に環境変数に入れておくと、Next.js や dotenv は .env の同じキーで上書きしないので、
// Pi ではなくローカルの DB が使われる。
// 使い方: node scripts/with-local-db.mjs <コマンド> [引数...]
import { spawn } from "node:child_process";

process.loadEnvFile(".env.db-local");

const [command, ...args] = process.argv.slice(2);
const child = spawn(command, args, { stdio: "inherit" });

// Ctrl+C などを子プロセスに伝える
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
child.on("exit", (code, signal) => {
  process.exit(signal ? 1 : (code ?? 0));
});
