import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // web(画面)は DB に触らず、API を通してデータを扱う。
  // npm workspaces ではパッケージがルートの node_modules にリンクされるので、
  // 依存に書いていなくても import できてしまう。lint で禁止して、CI で止める
  {
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@tsumee/db",
              message: "web から DB は使えません。API(apps/api)を呼んでください",
            },
            {
              name: "@prisma/client",
              message: "web から DB は使えません。API(apps/api)を呼んでください",
            },
            {
              name: "@prisma/adapter-mariadb",
              message: "web から DB は使えません。API(apps/api)を呼んでください",
            },
          ],
        },
      ],
    },
  },
  // 書式(インデント・改行など)は Prettier に任せるので、ESLint の書式のルールを切る。
  // ほかの設定より後に置く(後に書いたものが優先される)
  prettier,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
