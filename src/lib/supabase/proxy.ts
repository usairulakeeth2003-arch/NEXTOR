import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { resolveUserRole } from "@/lib/auth/rbac";
import { getSupabaseConfig, isSupabaseConfigured } from "./config";

const PROTECTED_PAGE_PREFIXES = [
  "/dashboard",
  "/profile",
  "/skill-gap",
  "/learning-pathway",
  "/job-recommendation",
  "/reset-password",
  "/admin",
];

const ADMIN_PAGE_PREFIXES = ["/admin"];

const PROTECTED_API_PREFIXES = [
  "/api/profile",
  "/api/skill-gap",
  "/api/learning-pathway",
  "/api/job-recommendations",
  "/api/admin",
  "/api/ai",
];

const ADMIN_API_PREFIXES = ["/api/admin"];

const AUTH_PAGES = ["/login", "/register", "/forgot-password"];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isLocalHost(host: string): boolean {
  const hostname = host.split(":")[0]?.toLowerCase() ?? "";
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

function isHttpsRequest(request: NextRequest): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim() === "https";
  }
  return request.nextUrl.protocol === "https:";
}

export async function updateSession(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get("host") ?? request.nextUrl.host;
  const https = isHttpsRequest(request);

  // Enforce HTTPS for non-local production traffic
  if (
    process.env.NODE_ENV === "production" &&
    !https &&
    !isLocalHost(host)
  ) {
    const httpsUrl = new URL(`https://${host}${pathname}${search}`);
    return NextResponse.redirect(httpsUrl, 308);
  }

  if (!isSupabaseConfigured()) {
    if (matchesPrefix(pathname, PROTECTED_API_PREFIXES)) {
      return NextResponse.json(
        {
          error:
            "Authentication service is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
        },
        { status: 503 }
      );
    }

    if (matchesPrefix(pathname, PROTECTED_PAGE_PREFIXES)) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });
  const { url, anonKey } = getSupabaseConfig();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, {
            ...options,
            httpOnly: options?.httpOnly ?? true,
            sameSite: options?.sameSite ?? "lax",
            secure: https ? true : options?.secure,
          })
        );
      },
    },
  });

  // Always call getUser() on the server so the Supabase JWT is revalidated.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && matchesPrefix(pathname, PROTECTED_API_PREFIXES)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!user && matchesPrefix(pathname, PROTECTED_PAGE_PREFIXES)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user) {
    const role = resolveUserRole(user);

    if (matchesPrefix(pathname, ADMIN_API_PREFIXES) && role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden. Administrator privileges required." },
        { status: 403 }
      );
    }

    if (matchesPrefix(pathname, ADMIN_PAGE_PREFIXES) && role !== "admin") {
      const dashboardUrl = request.nextUrl.clone();
      dashboardUrl.pathname = "/dashboard";
      dashboardUrl.search = "";
      return NextResponse.redirect(dashboardUrl);
    }

    if (matchesPrefix(pathname, AUTH_PAGES)) {
      const dashboardUrl = request.nextUrl.clone();
      dashboardUrl.pathname = "/dashboard";
      dashboardUrl.search = "";
      return NextResponse.redirect(dashboardUrl);
    }
  }

  return supabaseResponse;
}
