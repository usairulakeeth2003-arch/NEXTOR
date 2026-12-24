import { NextResponse } from "next/server";
import { ROLE_PERMISSIONS } from "@/lib/auth/rbac";
import { getAdminOverview } from "@/lib/nextor-service";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";

export async function GET() {
  const auth = await requireAuthenticatedUser("admin:overview:read");
  if (auth.errorResponse) return auth.errorResponse;

  return NextResponse.json({
    adminEmail: auth.user.email ?? "",
    role: auth.role,
    rolePermissions: ROLE_PERMISSIONS,
    overview: await getAdminOverview(),
  });
}
