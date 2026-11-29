import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { getSafeNextPath } from "@/lib/nextPath";
import SignupForm from "./SignupForm";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const next = getSafeNextPath((await searchParams).next);

  const user = await getCurrentUser();
  if (user) {
    redirect(next ?? "/home");
  }

  return <SignupForm next={next} />;
}
