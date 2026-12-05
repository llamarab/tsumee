import crypto from "node:crypto";

// メールで送る6桁の認証コードのルール(登録とメールアドレスの変更で使う)

// コードの有効期限(10分)
export const CODE_TTL_MS = 1000 * 60 * 10;
// コードを間違えられる回数(6桁を総当たりで当てられないように)
export const MAX_CODE_ATTEMPTS = 5;
// コードを送り直せるまでの時間(60秒。メールを大量に送らせないように)
export const RESEND_INTERVAL_MS = 1000 * 60;

/** 6桁の認証コードを作る(000000〜999999。暗号用の乱数を使う) */
export function generateCode(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

/** コードのハッシュ。DB にはコードそのものではなく、これを入れる */
export function hashCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

/** 入力されたコードが、DB のハッシュと合うか(かかる時間で中身を推測されないように比べる) */
export function codeMatches(code: string, codeHash: string): boolean {
  return crypto.timingSafeEqual(Buffer.from(hashCode(code)), Buffer.from(codeHash));
}
