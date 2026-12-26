import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import {
  hasPermission,
  resolveUserRole,
  type Permission,
  type UserRole,
} from "@/lib/auth/rbac";
import { isSupabaseConfigured } from "./config";
import { createClient } from "./server";

type AuthSuccess = { user: User; role: UserRole; errorResponse?: never };
type AuthFailure = { user?: never; role?: never; errorResponse: NextResponse };

export async function requireAuthenticatedUser(
  requiredPermission?: Permission
): Promise<AuthSuccess | AuthFailure> {
  if (!isSupabaseConfigured()) {
    return {
      errorResponse: NextResponse.json(
        {
          error:
            "Authentication service is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
        },
        { status: 503 }
      ),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Unauthorized. Please sign in to access this resource." },
        { status: 401 }
      ),
    };
  }

  const role = resolveUserRole(user);

  if (requiredPermission && !hasPermission(role, requiredPermission)) {
    await recordAuditEvent({
      actorId: user.id,
      actorEmail: user.email ?? "unknown@nextor.io",
      actorRole: role,
      category: "security",
      action: "PERMISSION_DENIED",
      target: requiredPermission,
      severity: "warning",
      status: "denied",
      details: `Blocked access to "${requiredPermission}" for role "${role}".`,
    });

    return {
      errorResponse: NextResponse.json(
        {
          error: `Forbidden. Role "${role}" lacks "${requiredPermission}" permission.`,
        },
        { status: 403 }
      ),
    };
  }

  return { user, role };
}
