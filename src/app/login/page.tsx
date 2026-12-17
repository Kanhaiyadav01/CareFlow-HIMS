import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import SignIn from "@/components/SignIn";
export default async function Login() {
  if (await getSession()) redirect("/dashboard");
  return <SignIn />;
}
