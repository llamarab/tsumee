import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import SignupForm from "./SignupForm";

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/mypage");
  }

  return <SignupForm />;
}