import { redirect } from "next/navigation";
import { getSessionOrNull } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionOrNull();
  if (!user) redirect("/login");
  if (user.role === "ADMIN") redirect("/admin");
  redirect("/partner");
}
