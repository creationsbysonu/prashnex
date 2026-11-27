import { NextResponse, type NextRequest } from "next/server";

const LOCALE_COOKIE = "px_locale";

export function middleware(request: NextRequest): NextResponse {
  const preferred = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = preferred === "ne" ? "ne" : "en";
  return NextResponse.redirect(new URL(`/${locale}`, request.url));
}

export const config = {
  matcher: ["/"],
};
