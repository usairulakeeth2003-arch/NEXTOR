import { connection, NextResponse } from "next/server";
import { getPermissionsForRole, resolveUserRole } from "@/lib/auth/rbac";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  await connection();

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      authenticated: false,
      user: null,
    });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({
      configured: true,
      authenticated: false,
      user: null,
    });
  }

  const role = resolveUserRole(user);
  const fullName =
    role === "admin"
      ? "Admin"
      : typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : user.email ?? "NEXTOR User";

  return NextResponse.json({
    configured: true,
    authenticated: true,
    user: {
      id: user.id,
      email: user.email ?? "",
      fullName,
      role,
      permissions: getPermissionsForRole(role),
    },
  });
}
