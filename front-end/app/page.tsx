// app/page.tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function RootPage() {
  const cookieStore = await cookies();
  const session = cookieStore.get("erp_session")?.value;

  if (!session) {
    redirect("/login");
  }

  redirect("/home");
}
