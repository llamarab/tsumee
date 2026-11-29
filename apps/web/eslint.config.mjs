import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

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
            { name: "@noname/db", message: "web から DB は使えません。API(apps/api)を呼んでください" },
            { name: "@prisma/client", message: "web から DB は使えません。API(apps/api)を呼んでください" },
            { name: "@prisma/adapter-mariadb", message: "web から DB は使えません。API(apps/api)を呼んでください" },
          ],
        },
      ],
    },
  },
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
