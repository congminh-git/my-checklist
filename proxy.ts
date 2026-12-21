import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "my_tasks_session";

/**
 * Lightweight route protection: redirects requests without a session cookie.
 * The cookie is fully verified server-side in layouts and every mutation;
 * this proxy only avoids rendering protected pages for anonymous visitors.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_COOKIE);

  if (pathname === "/login") {
    if (hasSession) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  }

  if (!hasSession) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/api/tasks/export", "/login"],
};
