import type { ReactNode } from "react";
import PageContainer from "@/components/PageContainer";
import { LEGAL_ESTABLISHED } from "@/lib/legal";
import { emphasisText, pageTitleText } from "@/lib/textStyles";

// 利用規約・プライバシーポリシーの見た目(見出し・前書き・節の並び・制定日)。
// ログインしなくても開ける(proxy.ts の PUBLIC_PATHS)
export default function LegalDocument({
  title,
  intro,
  children,
}: {
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <PageContainer size="wide">
      <h1 className={pageTitleText}>{title}</h1>
      <p className="mt-6 text-sm/relaxed">{intro}</p>
      <div className="mt-8 grid gap-8">{children}</div>
      <p className="mt-10 text-right text-xs text-muted-foreground">制定日: {LEGAL_ESTABLISHED}</p>
    </PageContainer>
  );
}

/** 1つの節(見出しと本文)。本文は段落か箇条書き(LegalList)で書く */
export function LegalSection({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="grid gap-2 text-sm/relaxed">
      <h2 className={`text-base ${emphasisText}`}>{heading}</h2>
      {children}
    </section>
  );
}

/** 節の中の箇条書き */
export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="grid list-disc gap-1 pl-5">{children}</ul>;
}
