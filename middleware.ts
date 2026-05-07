import { NextRequest, NextResponse } from "next/server";
import { checkBasicAuth, unauthorizedResponse } from "@/lib/auth/basic-auth";

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (path.startsWith("/admin") || path.startsWith("/api/admin")) {
    if (!checkBasicAuth(req.headers.get("authorization"))) {
      return unauthorizedResponse();
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};