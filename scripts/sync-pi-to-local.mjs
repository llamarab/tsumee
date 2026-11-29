// Pi の DB のデータを、Mac のローカル DB にまるごと上書きコピーする。
// 使い方: npm run db:local:sync
//   コピー元(Pi)   … .env の DB_*
//   コピー先(ローカル) … .env.db-local の DB_*（with-env.mjs --local が process.env に入れる）
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import mariadb from "mariadb";

// 外部キーの親 → 子の順
const TABLES = [
  "users",
  "group_table",
  "group_memberships",
  "invite_codes",
  "posts",
  "post_groups",
  "sessions",
];
const BATCH_SIZE = 500;
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1"];

function dbConfig(env) {
  return {
    host: env.DB_HOST,
    port: Number(env.DB_PORT),
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    // BIGINT や日時をそのまま書き戻せる形で受け取る
    bigIntAsNumber: false,
    insertIdAsNumber: false,
    dateStrings: true,
  };
}

const piConfig = dbConfig(parseEnv(readFileSync(".env", "utf8")));
const localConfig = dbConfig(process.env);

// 安全チェック: コピー先がローカルでなければ何もしない（Pi のデータを消さないため）
if (!LOCAL_HOSTS.includes(localConfig.host)) {
  console.error(
    `コピー先の DB_HOST が "${localConfig.host}" です。ローカル以外には書き込みません。`,
  );
  console.error("npm run db:local:sync から実行してください。");
  process.exit(1);
}

async function appliedMigrations(conn) {
  const rows = await conn.query(
    "SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name",
  );
  return rows.map((r) => r.migration_name);
}

const pi = await mariadb.createConnection(piConfig);
const local = await mariadb.createConnection(localConfig);

try {
  // 安全チェック: テーブル構造（マイグレーション）が一致していること
  const piMigrations = await appliedMigrations(pi);
  const localMigrations = await appliedMigrations(local);
  if (piMigrations.join() !== localMigrations.join()) {
    const missing = piMigrations.filter((m) => !localMigrations.includes(m));
    console.error("Pi とローカルでマイグレーションが一致しません。");
    if (missing.length) console.error("ローカルに無いもの:", missing.join(", "));
    console.error("先に npm run db:local:migrate を実行してください。");
    process.exitCode = 1;
  } else {
    await local.query("SET FOREIGN_KEY_CHECKS = 0");
    await local.beginTransaction();

    const counts = {};
    for (const table of TABLES) {
      await local.query(`DELETE FROM \`${table}\``);
      const rows = await pi.query(`SELECT * FROM \`${table}\``);
      if (rows.length) {
        const columns = Object.keys(rows[0]);
        const sql = `INSERT INTO \`${table}\` (${columns.map((c) => `\`${c}\``).join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`;
        for (let i = 0; i < rows.length; i += BATCH_SIZE) {
          const batch = rows.slice(i, i + BATCH_SIZE).map((r) => columns.map((c) => r[c]));
          await local.batch(sql, batch);
        }
      }
      counts[table] = rows.length;
    }

    await local.commit();
    await local.query("SET FOREIGN_KEY_CHECKS = 1");

    console.log("Pi → ローカルへのコピーが完了しました。");
    console.table(counts);
  }
} catch (e) {
  await local.rollback().catch(() => {});
  throw e;
} finally {
  await pi.end();
  await local.end();
}
