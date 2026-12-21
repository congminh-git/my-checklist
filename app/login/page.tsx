import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/auth/login-form";
import { CheckSquare } from "lucide-react";

// Reads the session cookie, so it renders per request.
export const instant = false;

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
            <CheckSquare className="size-6" aria-hidden />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-indigo-950">My Tasks</h1>
          <p className="mt-1 text-sm text-slate-500">
            Đăng nhập để quản lý công việc.
          </p>
        </div>
        <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
