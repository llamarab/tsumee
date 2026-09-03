import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/mypage");
  }

  return <LoginForm />;
}