// Google でのログイン(OAuth 2.0 / OpenID Connect)で、Google と話す部分。
// 流れ:
// 1. web が、ブラウザを Google のログイン画面へ移す(PKCE の code_challenge と state 付き)
// 2. ログインが済むと、Google がブラウザを web の /auth/google/callback に戻す(?code= 付き)
// 3. web が、そのコードと PKCE の code_verifier を API に渡す
// 4. API(ここ)が、コードを Google に渡してアクセストークンに換え、それでアカウントの情報を受け取る
// クライアントのシークレットは API だけが持つ(web やブラウザには出さない)

/** Google から受け取る、アカウントの情報 */
export type GoogleProfile = {
  /** Google のアカウントの番号(メールアドレスが変わっても変わらない) */
  sub: string;
  email: string;
  /** Google がメールアドレスを確認済みか */
  emailVerified: boolean;
  /** Google に登録されている名前(無いこともある) */
  name: string | null;
};

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

/**
 * Google から戻ってきたときのコードを、アカウントの情報に換える。
 * コードが使えない(期限切れ・使い済みなど)ときや、Google と話せないときは例外になる
 */
export async function exchangeGoogleCode(input: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
}): Promise<GoogleProfile> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("GOOGLE_CLIENT_ID と GOOGLE_CLIENT_SECRET を設定してください");
  }

  // コードをアクセストークンに換える。PKCE の code_verifier も渡し、
  // ログインを始めたのと同じ相手からの頼みかを Google に確かめてもらう
  const tokenRes = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: input.code,
      code_verifier: input.codeVerifier,
      redirect_uri: input.redirectUri,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`Google のトークンを受け取れませんでした(${tokenRes.status})`);
  }
  const { access_token: accessToken } = (await tokenRes.json()) as { access_token?: string };
  if (!accessToken) throw new Error("Google の返事にアクセストークンがありません");

  // アクセストークンで、アカウントの情報を受け取る(Google と直接話すので、中身は信用できる)
  const infoRes = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!infoRes.ok) {
    throw new Error(`Google のアカウントの情報を受け取れませんでした(${infoRes.status})`);
  }
  const info = (await infoRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  if (!info.sub || !info.email) throw new Error("Google のアカウントの情報が足りません");

  return {
    sub: info.sub,
    email: info.email.toLowerCase(),
    emailVerified: info.email_verified === true,
    name: info.name?.trim() || null,
  };
}
