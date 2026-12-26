import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { resolveUserRole } from "@/lib/auth/rbac";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    await recordAuditEvent({
      actorId: user.id,
      actorEmail: user.email ?? "user@nextor.io",
      actorRole: resolveUserRole(user),
      category: "auth",
      action: "USER_SIGNED_OUT",
      target: "session",
      severity: "info",
      status: "success",
      details: "User ended authenticated session.",
    });
  }

  await supabase.auth.signOut();

  return NextResponse.json({ ok: true });
}
