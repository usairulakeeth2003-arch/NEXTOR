import { NextRequest, NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import {
  fetchRlsSystemSettings,
  saveRlsSystemSettings,
} from "@/lib/nextor-db";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { parseJsonBody } from "@/lib/validation/request";
import { systemSettingsSchema } from "@/lib/validation/workspace";

export async function GET() {
  const auth = await requireAuthenticatedUser("admin:roles:manage");
  if (auth.errorResponse) return auth.errorResponse;

  const result = await fetchRlsSystemSettings();
  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAuthenticatedUser("admin:roles:manage");
  if (auth.errorResponse) return auth.errorResponse;

  const parsed = await parseJsonBody(request, systemSettingsSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  const result = await saveRlsSystemSettings(auth.user.id, parsed.data);

  await recordAuditEvent({
    actorId: auth.user.id,
    actorEmail: auth.user.email ?? "admin@nextor.io",
    actorRole: auth.role,
    category: "admin",
    action: "SYSTEM_SETTINGS_UPDATED",
    target: "system_settings/default",
    severity: "warning",
    status: "success",
    details: `Updated system settings (maintenanceMode=${parsed.data.maintenanceMode}, strongPassword=${parsed.data.strongPassword}).`,
  });

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
