import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)", "/interview(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  const { userId } = await auth();
  const path = req.nextUrl.pathname;

  // 1. If user is signed in and visits Sign-in, redirect to Dashboard.
  if (userId && path === "/sign-in") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // 2. Protect Dashboard and Interview routes.
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
