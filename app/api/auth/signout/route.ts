// app/api/auth/signout/route.ts
import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth";

function clearSessionCookies(response: NextResponse) {
  // Clear the primary session cookie determined by environment (secure vs non-secure)
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });

  // Also clear the alternate variant to handle any mismatch
  const altCookie =
    SESSION_COOKIE_NAME === "__Secure-next-auth.session-token"
      ? "next-auth.session-token"
      : "__Secure-next-auth.session-token";

  response.cookies.set(altCookie, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
}

export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/login", request.url));
  clearSessionCookies(response);
  return response;
}

export async function POST(request: NextRequest) {
  try {
    const response = NextResponse.json({ message: "Signed out successfully" });
    clearSessionCookies(response);
    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to sign out";
    console.error("Error signing out:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
