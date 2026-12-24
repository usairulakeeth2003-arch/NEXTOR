import { NextRequest, NextResponse } from "next/server";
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
  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
