import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { getAdminOverview } from "@/lib/nextor-service";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { createClient } from "@/lib/supabase/server";

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("Could not find the table"))
  );
}

export async function GET() {
  const auth = await requireAuthenticatedUser("admin:roles:manage");
  if (auth.errorResponse) return auth.errorResponse;

  const supabase = await createClient();
  const timestamp = new Date().toISOString();
  const dateStamp = timestamp.slice(0, 10);

  const [profilesRes, skillsRes, progressRes, savedJobsRes, benchmarksRes] =
    await Promise.all([
      supabase
        .from("profiles")
        .select(
          "id, full_name, email, location, current_role, target_role, years_experience, bio, role, status, created_at, updated_at"
        ),
      supabase
        .from("user_skills")
        .select("user_id, id, name, category, level, score, updated_at"),
      supabase
        .from("learning_progress")
        .select("user_id, module_id, completed, updated_at"),
      supabase
        .from("saved_jobs")
        .select("user_id, job_id, saved, updated_at"),
      supabase
        .from("role_benchmarks")
        .select("role_name, requirements, updated_at"),
    ]);

  const tablesMissing =
    isMissingTableError(profilesRes.error) ||
    isMissingTableError(skillsRes.error) ||
    isMissingTableError(progressRes.error) ||
    isMissingTableError(savedJobsRes.error) ||
    isMissingTableError(benchmarksRes.error);

  const payload = tablesMissing
    ? {
        backupVersion: "1.0",
        source: "nextor-memory-fallback",
        exportedAt: timestamp,
        exportedBy: auth.user.email ?? auth.user.id,
        overview: await getAdminOverview(),
      }
    : {
        backupVersion: "1.0",
        source: "supabase-postgresql",
        exportedAt: timestamp,
        exportedBy: auth.user.email ?? auth.user.id,
        tables: {
          profiles: profilesRes.data ?? [],
          user_skills: skillsRes.data ?? [],
          learning_progress: progressRes.data ?? [],
          saved_jobs: savedJobsRes.data ?? [],
          role_benchmarks: benchmarksRes.data ?? [],
        },
      };

  await recordAuditEvent({
    actorId: auth.user.id,
    actorEmail: auth.user.email ?? "admin@nextor.io",
    actorRole: auth.role,
    category: "backup",
    action: "DATABASE_BACKUP_EXPORTED",
    target: `nextor-backup-${dateStamp}.json`,
    severity: "info",
    status: "success",
    details: `Exported system backup snapshot (${tablesMissing ? "memory-fallback" : "supabase-postgresql"}).`,
  });

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="nextor-backup-${dateStamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
