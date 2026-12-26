import { NextRequest, NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import {
  getJobRecommendations,
  isKnownJobId,
  toggleSavedJob,
} from "@/lib/nextor-service";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { parseJsonBody } from "@/lib/validation/request";
import { toggleSavedJobSchema } from "@/lib/validation/workspace";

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
  const auth = await requireAuthenticatedUser("job_recommendations:read");
  if (auth.errorResponse) return auth.errorResponse;

  return NextResponse.json(await getJobRecommendations(toSeed(auth.user)));
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAuthenticatedUser("job_recommendations:write");
  if (auth.errorResponse) return auth.errorResponse;

  const parsed = await parseJsonBody(request, toggleSavedJobSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  if (!isKnownJobId(parsed.data.jobId)) {
    return NextResponse.json(
      { error: "Unknown job recommendation ID." },
      { status: 404 }
    );
  }

  const updated = await toggleSavedJob(
    toSeed(auth.user),
    parsed.data.jobId,
    parsed.data.saved
  );

  await recordAuditEvent({
    actorId: auth.user.id,
    actorEmail: auth.user.email ?? "unknown@nextor.io",
    actorRole: auth.role,
    category: "jobs",
    action: "JOB_BOOKMARK_UPDATED",
    target: parsed.data.jobId,
    severity: "info",
    status: "success",
    details: `${parsed.data.saved ? "Saved" : "Removed"} job bookmark (${parsed.data.jobId}).`,
  });

  return NextResponse.json(updated);
}
