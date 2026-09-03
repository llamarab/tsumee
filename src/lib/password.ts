import { Algorithm, hash, verify} from "@node-rs/argon2";

const ARGON2_OPTIONS = {
  algorithm: Algorithm.Argon2id, // GPU攻撃・サイドチャネル攻撃の両方に強いハイブリッド型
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