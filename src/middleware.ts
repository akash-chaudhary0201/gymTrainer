import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const hasSession = request.cookies.has("gym_session");

  // Define paths that require authentication
  const isDashboardPath = path.startsWith("/dashboard");
  const isAuthPath = path === "/login";
  const isRootPath = path === "/";

  if (isDashboardPath && !hasSession) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if ((isAuthPath || isRootPath) && hasSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (isRootPath && !hasSession) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/dashboard/:path*"],
};
