import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

// Reads the session cookie, so it renders per request.
export const instant = false;

export default async function Home() {
  const session = await getSession();
  redirect(session ? "/dashboard" : "/login");
}
