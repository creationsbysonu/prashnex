import { NextResponse, type NextRequest } from "next/server";

const LOCALE_COOKIE = "px_locale";

/**
 * Root locale redirect. This used to live in middleware, which Vercel Services reject because
 * middleware builds as an Edge Function. A route handler keeps the same behaviour with no Edge
 * output, and needs no root layout at the app root.
 */
export function GET(request: NextRequest) {
  const locale = request.cookies.get(LOCALE_COOKIE)?.value === "ne" ? "ne" : "en";
  return NextResponse.redirect(new URL(`/${locale}`, request.url), 308);
}
