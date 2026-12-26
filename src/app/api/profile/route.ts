import { NextRequest, NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import {
  getAvailableTargetRoles,
  getUserProfile,
  updateUserProfile,
} from "@/lib/nextor-service";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { parseJsonBody } from "@/lib/validation/request";
import { updateProfileSchema } from "@/lib/validation/workspace";

function toSeed(user: { id: string; email?: string; user_metadata?: Record<string, unknown> }) {
  return {
    userId: user.id,
    email: user.email,
    fullName:
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : undefined,
  };
}

export async function GET() {
  const auth = await requireAuthenticatedUser("profile:read");
  if (auth.errorResponse) return auth.errorResponse;

  return NextResponse.json({
    profile: await getUserProfile(toSeed(auth.user)),
    availableTargetRoles: getAvailableTargetRoles(),
  });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAuthenticatedUser("profile:write");
  if (auth.errorResponse) return auth.errorResponse;

  const parsed = await parseJsonBody(request, updateProfileSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  const validRoles = getAvailableTargetRoles();
  if (parsed.data.targetRole && !validRoles.includes(parsed.data.targetRole)) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        details: { targetRole: ["Selected target role is not supported."] },
      },
      { status: 400 }
    );
  }

  const updated = await updateUserProfile(toSeed(auth.user), parsed.data);

  await recordAuditEvent({
    actorId: auth.user.id,
    actorEmail: auth.user.email ?? "unknown@nextor.io",
    actorRole: auth.role,
    category: "profile",
    action: "PROFILE_UPDATED",
    target: updated.targetRole,
    severity: "info",
    status: "success",
    details: `Updated profile details and ${updated.skills.length} tracked skill(s).`,
  });

  return NextResponse.json({
    profile: updated,
    availableTargetRoles: validRoles,
  });
}
