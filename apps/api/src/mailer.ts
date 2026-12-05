import nodemailer from "nodemailer";

// メールを送る。送り先のサーバー(SMTP)は環境変数で決める。
// - 開発中: Mac の Mailpit(SMTP_HOST=127.0.0.1, SMTP_PORT=1025)。届いたメールは http://localhost:8025 で見る
// - 本番: メール配信サービス(Amazon SES など)の接続先と、SMTP_USER・SMTP_PASSWORD を渡す
const port = Number(process.env.SMTP_PORT ?? 1025);
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? "127.0.0.1",
  port,
  // 465 番は最初から暗号化して話す決まり。それ以外(587 など)は STARTTLS で暗号化する
  secure: port === 465,
  auth: process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
    : undefined,
});

const from = process.env.MAIL_FROM ?? "招待制グループブログ <noreply@noname.local>";

/** テキストのメールを1通送る。送れなかったら例外になる */
export async function sendMail(mail: { to: string; subject: string; text: string }): Promise<void> {
  await transporter.sendMail({ from, ...mail });
}
