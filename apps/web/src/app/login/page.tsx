import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { getSafeNextPath } from "@/lib/nextPath";
import LegalLinks from "@/components/LegalLinks";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "ログイン" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const next = getSafeNextPath((await searchParams).next);

  const user = await getCurrentUser();
  if (user) {
    redirect(next ?? "/home");
  }

  return (
    <>
      <LoginForm next={next} />
      {/* 登録の前に読めるように、利用規約とプライバシーポリシーへのリンクを下に出す */}
      <div className="mt-auto">
        <LegalLinks />
      </div>
    </>
  );
}
