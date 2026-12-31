import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PAGES = ["/login", "/register"];

/**
 * Sends signed-out visitors to the login page before anything renders. This only checks that a
 * cookie exists; the backend verifies the session on every request for data.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PAGES.includes(pathname) || request.cookies.has("mealtrack_session")) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] };
