import { hash, verify } from "@node-rs/argon2";

// @node-rs/argon2 の Algorithm は const enum で、isolatedModules が有効だと
// Algorithm.Argon2id と書けない(型チェックでエラーになる)ため、同じ値の数字で指定する。
// (Argon2d = 0, Argon2i = 1, Argon2id = 2)
const ARGON2ID = 2;

const ARGON2_OPTIONS = {
  algorithm: ARGON2ID, // Argon2id: GPU攻撃・サイドチャネル攻撃の両方に強いハイブリッド型
  memoryCost: 19456, // 19MB分のメモリを使う
  timeCost: 2,       // 2回繰り返し計算する
  parallelism: 1,    // 1スレッドで計算
};

// 平文パスワード → ハッシュ化された文字列
export async function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

// 平文パスワードとDB保存済みハッシュを比較して、一致するか確認
export async function verifyPassword(
  hashedPassword: string,
  plainPassword: string
): Promise<boolean> {
  return verify(hashedPassword, plainPassword);
}