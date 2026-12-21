"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession, verifyCredentials } from "@/lib/auth";

export type LoginState = { error: string | null };

export async function login(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!username.trim() || !password) {
    return { error: "Vui lòng nhập tên đăng nhập và mật khẩu." };
  }

  let user;
  try {
    user = await verifyCredentials(username, password);
  } catch (error) {
    console.error("Login failed:", error);
    return { error: "Đã xảy ra lỗi. Vui lòng thử lại." };
  }

  if (!user) {
    return { error: "Tên đăng nhập hoặc mật khẩu không đúng." };
  }

  await createSession(user);
  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}
