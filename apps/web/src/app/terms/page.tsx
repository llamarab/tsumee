import type { Metadata } from "next";
import Link from "next/link";
import LegalDocument, { LegalList, LegalSection } from "@/components/LegalDocument";
import { SUPPORT_EMAIL } from "@/lib/legal";
import { SITE_NAME } from "@/lib/site";

// 利用規約(/terms)。Google のログインの同意画面にも、このページのリンクを登録する
export const metadata: Metadata = { title: "利用規約" };

export default function TermsPage() {
  return (
    <LegalDocument
      title="利用規約"
      intro={`この利用規約は、${SITE_NAME}(以下「本サービス」)を利用するときの決まりです。本サービスを利用した時点で、この規約に同意したものとみなします。`}
    >
      <LegalSection heading="1. アカウント">
        <LegalList>
          <li>登録には、自分が使えるメールアドレスか Google アカウントを使ってください</li>
          <li>
            アカウントは本人だけが使い、ログインに使うメールや Google
            アカウントは本人の責任で管理してください
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection heading="2. 禁止事項">
        <p>次のことをしてはいけません。</p>
        <LegalList>
          <li>法令や公序良俗に反すること</li>
          <li>他人の著作権・肖像権・プライバシーなどの権利を侵害すること</li>
          <li>他人になりすますこと</li>
          <li>他人の個人情報を、本人の同意なく投稿すること</li>
          <li>他の利用者への嫌がらせや、差別的・暴力的な投稿</li>
          <li>宣伝や勧誘を目的とした投稿・招待</li>
          <li>本サービスへの不正なアクセス、過度な負荷をかけること、運営を妨げること</li>
          <li>その他、運営者が不適切と判断すること</li>
        </LegalList>
      </LegalSection>

      <LegalSection heading="3. 投稿の権利">
        <LegalList>
          <li>投稿の著作権は、投稿した利用者にあります</li>
          <li>
            運営者は、本サービスを提供するのに必要な範囲(保存・表示・バックアップなど)でのみ、投稿を取り扱います
          </li>
          <li>
            投稿する内容について、必要な権利を持っていることは、利用者が責任を持って確かめてください
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection heading="4. グループ">
        <LegalList>
          <li>グループの管理者は、メンバーの除名や、投稿をグループから外すことができます</li>
          <li>グループ内での利用者どうしのやりとりは、利用者どうしで解決してください</li>
        </LegalList>
      </LegalSection>

      <LegalSection heading="5. 利用の停止">
        <p>
          この規約に反した場合や、運営者が必要と判断した場合は、事前に知らせずに、投稿の非表示・削除、利用の停止、アカウントの削除を行うことがあります。
        </p>
      </LegalSection>

      <LegalSection heading="6. サービスの変更・停止">
        <p>
          本サービスは個人が運営しています。内容の変更や、メンテナンス・障害などによる一時的な停止、サービスの終了をすることがあります。終了するときは、できるかぎり事前にお知らせします。
        </p>
      </LegalSection>

      <LegalSection heading="7. 免責">
        <LegalList>
          <li>
            本サービスは、現状のままで提供します。不具合がないことや、特定の目的に合うことは保証しません
          </li>
          <li>
            本サービスの利用や、停止・データの消失などによって利用者に生じた損害について、運営者は、運営者の故意または重大な過失による場合を除き、責任を負いません
          </li>
          <li>大切な投稿は、利用者自身でも控えを残すことをおすすめします</li>
        </LegalList>
      </LegalSection>

      <LegalSection heading="8. 個人情報">
        <p>
          個人情報は、
          <Link href="/privacy" className="underline">
            プライバシーポリシー
          </Link>
          に従って取り扱います。
        </p>
      </LegalSection>

      <LegalSection heading="9. 規約の変更">
        <p>
          この規約は、必要に応じて変更することがあります。重要な変更は、本サービス上でお知らせします。変更後に本サービスを利用した場合は、変更後の規約に同意したものとみなします。
        </p>
      </LegalSection>

      <LegalSection heading="10. 準拠法とお問い合わせ">
        <LegalList>
          <li>この規約は、日本の法律に従って解釈します</li>
          <li>
            お問い合わせ先:{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">
              {SUPPORT_EMAIL}
            </a>
          </li>
        </LegalList>
      </LegalSection>
    </LegalDocument>
  );
}
