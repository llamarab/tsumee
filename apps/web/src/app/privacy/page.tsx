import type { Metadata } from "next";
import LegalDocument, { LegalList, LegalSection } from "@/components/LegalDocument";
import { SUPPORT_EMAIL } from "@/lib/legal";
import { SITE_NAME } from "@/lib/site";

// プライバシーポリシー(/privacy)。Google のログインの同意画面にも、このページのリンクを登録する。
// 集める情報や使い方を変えたら(新しい外部サービス・Cookie など)、ここも直す
export const metadata: Metadata = { title: "プライバシーポリシー" };

export default function PrivacyPage() {
  return (
    <LegalDocument
      title="プライバシーポリシー"
      intro={`${SITE_NAME}(以下「本サービス」)の運営者(以下「運営者」)は、利用者の個人情報を次のとおり取り扱います。`}
    >
      <LegalSection heading="1. 取得する情報">
        <LegalList>
          <li>メールアドレス</li>
          <li>ユーザー名</li>
          <li>
            Google でログインした場合は、Google アカウントの識別番号とメールアドレス。Google
            アカウントの名前は、登録のときにユーザー名の候補として表示するためだけに使います
          </li>
          <li>利用者が登録した内容(投稿のタイトルと本文、グループ、アイコンの写真)</li>
          <li>ログインの状態を保つための情報</li>
          <li>
            本サービスの動作の記録(操作の日時や結果など。メールアドレスや投稿の本文は記録しません)
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection heading="2. 利用目的">
        <LegalList>
          <li>ログインと本人の確認(認証コードのメールの送信を含みます)</li>
          <li>本サービスの提供(投稿や、グループでの共有など)</li>
          <li>お問い合わせへの対応</li>
          <li>不正な利用の防止と、障害の調査・対応</li>
          <li>利用規約に反する利用への対応</li>
        </LegalList>
      </LegalSection>

      <LegalSection heading="3. 他の利用者に表示される情報">
        <LegalList>
          <li>
            投稿は、利用者が選んだグループのメンバーにだけ表示されます。グループを選ばない投稿は、本人にだけ表示されます
          </li>
          <li>ユーザー名とアイコンの写真は、同じグループのメンバーに表示されます</li>
          <li>メールアドレスは、他の利用者には表示されません</li>
        </LegalList>
      </LegalSection>

      <LegalSection heading="4. 第三者への提供">
        <p>法令に基づく場合などを除き、本人の同意なく個人情報を第三者に提供しません。</p>
      </LegalSection>

      <LegalSection heading="5. 外部サービスの利用">
        <p>
          本サービスの運営のため、次のサービスを利用しています。これらの事業者が、必要な範囲で情報を取り扱うことがあります。
        </p>
        <LegalList>
          <li>
            Amazon Web
            Services(サーバー、写真の保存、メールの送信。データは日本国内(東京リージョン)に保存しています)
          </li>
          <li>Google(Google でログインを選んだ場合の認証)</li>
          <li>Cloudflare(ドメインの管理と、お問い合わせのメールの転送)</li>
        </LegalList>
      </LegalSection>

      <LegalSection heading="6. Cookie などの利用">
        <LegalList>
          <li>ログインの状態を保つために、Cookie を使います</li>
          <li>
            Google でログインするときの手続きと、操作のあとのお知らせの表示に、一時的な Cookie
            を使います
          </li>
          <li>
            書きかけの投稿は、お使いのブラウザの中(localStorage)に保存します。投稿するまで、運営者のサーバーには送られません
          </li>
          <li>広告やアクセス解析のための Cookie は使っていません</li>
        </LegalList>
      </LegalSection>

      <LegalSection heading="7. 保存期間と削除">
        <LegalList>
          <li>
            アカウントを削除すると、メールアドレス・ユーザー名・投稿・アイコンの写真など、そのアカウントの情報を削除します
          </li>
          <li>障害に備えたバックアップには、削除のあとも最大で1週間ほど残ることがあります</li>
        </LegalList>
      </LegalSection>

      <LegalSection heading="8. 安全管理">
        <LegalList>
          <li>通信は HTTPS で暗号化しています</li>
          <li>認証コードは、そのままの形では保存していません</li>
          <li>保存した情報を扱えるのは、運営者に限っています</li>
        </LegalList>
      </LegalSection>

      <LegalSection heading="9. 開示・訂正・削除などのご請求">
        <p>
          本人から、保有する個人データの開示・訂正・利用停止・削除などを求められたときは、本人であることを確認したうえで、法令に従って対応します。ユーザー名・メールアドレス・アイコンの変更と、アカウントの削除は、本サービスの画面からも行えます。
        </p>
      </LegalSection>

      <LegalSection heading="10. 運営者とお問い合わせ">
        <p>
          本サービスは個人が運営しています。運営者の氏名と住所は、お問い合わせいただければ遅滞なくお知らせします。
        </p>
        <p>
          お問い合わせ先:{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">
            {SUPPORT_EMAIL}
          </a>
        </p>
      </LegalSection>

      <LegalSection heading="11. 改定">
        <p>
          このプライバシーポリシーは、必要に応じて変更することがあります。重要な変更は、本サービス上でお知らせします。変更後の内容は、このページに掲載した時点から効力を持ちます。
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
