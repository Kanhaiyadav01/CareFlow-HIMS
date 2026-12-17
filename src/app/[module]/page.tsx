import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { records } from "@/services/records";
import Workspace from "@/components/Workspace";
import { titles } from "@/lib/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const user = await getSession();
  if (!user) redirect("/login");
  const { module } = await params;
  if (!Object.hasOwn(titles, module)) notFound();
  if (
    user.role === "DOCTOR" &&
    !["dashboard", "patients", "appointments", "consultations"].includes(module)
  )
    redirect("/dashboard");
  return <Workspace user={user} initial={await records(user)} page={module} />;
}
