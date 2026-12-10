import Link from "next/link";

// 利用規約・プライバシーポリシーへのリンク。LP とログインの画面の下に小さく出す
export default function LegalLinks() {
  return (
    <footer className="pb-6 text-center text-xs text-muted-foreground">
      <Link href="/terms" className="hover:underline">
        利用規約
      </Link>
      <span className="mx-2" aria-hidden="true">
        ・
      </span>
      <Link href="/privacy" className="hover:underline">
        プライバシーポリシー
      </Link>
    </footer>
  );
}
