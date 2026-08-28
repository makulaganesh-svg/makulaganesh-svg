import { NextRequest, NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const SESSION_COOKIE = "bl_session";
const SESSION_TTL_SECONDS = 30 * 60;

function getSecret(): Uint8Array {
  return new TextEncoder().encode(process.env.SESSION_SECRET ?? "");
}

/** Sliding session timeout: every request with a valid session cookie renews its expiry. */
async function slideSession(req: NextRequest, res: NextResponse) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token || !process.env.SESSION_SECRET) return;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    const fresh = await new SignJWT({
      userId: payload.userId,
      name: payload.name,
      email: payload.email,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
      .sign(getSecret());
    res.cookies.set(SESSION_COOKIE, fresh, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
  } catch {
    // Invalid/expired token — let it expire naturally, no need to act here.
  }
}

/**
 * Defense-in-depth CSRF check + security headers for every request.
 * Session cookies are already SameSite=Strict; this adds an explicit
 * same-origin check on state-changing API calls in case a browser's
 * SameSite handling ever falls back to Lax/None.
 */
export async function proxy(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/api/") && MUTATING_METHODS.has(req.method)) {
    const origin = req.headers.get("origin");
    if (origin && origin !== req.nextUrl.origin) {
      return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
    }
  }

  const res = NextResponse.next();
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "microphone=(self), camera=(), geolocation=()");

  if (!req.nextUrl.pathname.startsWith("/api/")) {
    await slideSession(req, res);
  }
  return res;
}

export const config = {
  matcher: "/((?!_next/static|_next/image|favicon.ico).*)",
};
