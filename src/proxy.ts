import { NextResponse, type NextRequest } from "next/server";
import { METHOD_HEADER, PATH_HEADER } from "@/lib/custom-role";

/** True when a name or value in the JSON text holds the NUL character, written there as \u0000. */
function holdsNul(json: string) {
  let found = false;
  try {
    JSON.parse(json, (key, value) => {
      if (key.includes("\0") || (typeof value === "string" && value.includes("\0"))) found = true;
      return value;
    });
  } catch {
    // Not JSON. The route answers that itself.
  }
  return found;
}

/**
 * The database cannot take the NUL character, so an API request that carries one is refused before a route fails on it.
 * The path and method are passed on, for the custom role checks. They replace anything the browser sent under those names.
 */
export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    const body = request.body ? await request.clone().text() : "";
    // Only a body with the escape can decode to a NUL, so other bodies are not parsed.
    if (request.url.includes("%00") || (body.includes("\\u0000") && holdsNul(body))) {
      return NextResponse.json({ success: false, message: "Remove the unsupported characters and try again." }, { status: 400 });
    }
  }
  const headers = new Headers(request.headers);
  headers.set(PATH_HEADER, request.nextUrl.pathname);
  headers.set(METHOD_HEADER, request.method);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/api/:path*", "/dashboard/:path*"] };
