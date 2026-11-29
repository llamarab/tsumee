import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { getSafeNextPath } from "@/lib/nextPath";
import LoginForm from "./LoginForm";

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

  return <LoginForm next={next} />;
}
