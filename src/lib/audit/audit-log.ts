import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export type AuditCategory =
  | "auth"
  | "profile"
  | "learning"
  | "jobs"
  | "admin"
  | "security"
  | "backup";

export type AuditSeverity = "info" | "warning" | "critical";
export type AuditStatus = "success" | "denied" | "error";

export interface AuditLogEntry {
  id: string;
  createdAt: string;
  actorId: string | null;
  actorEmail: string;
  actorRole: "admin" | "user" | "system";
  category: AuditCategory;
  action: string;
  target: string;
  severity: AuditSeverity;
  status: AuditStatus;
  details: string;
  ipAddress: string;
}

export interface NewAuditEventInput {
  actorId?: string | null;
  actorEmail: string;
  actorRole: "admin" | "user" | "system";
  category: AuditCategory;
  action: string;
  target?: string;
  severity?: AuditSeverity;
  status?: AuditStatus;
  details?: string;
  ipAddress?: string;
}

interface AuditRow {
  id: string;
  created_at: string;
  actor_id: string | null;
  actor_email: string;
  actor_role: "admin" | "user" | "system";
  category: AuditCategory;
  action: string;
  target: string;
  severity: AuditSeverity;
  status: AuditStatus;
  details: string;
  ip_address: string;
}

const MAX_MEMORY_LOGS = 250;

const globalForAudit = globalThis as unknown as {
  nextorAuditLogs?: AuditLogEntry[];
};

function getMemoryLogs(): AuditLogEntry[] {
  if (!globalForAudit.nextorAuditLogs) {
    const now = Date.now();
    globalForAudit.nextorAuditLogs = [
      {
        id: "aud_boot_1",
        createdAt: new Date(now - 1000 * 60 * 15).toISOString(),
        actorId: null,
        actorEmail: "system@nextor.io",
        actorRole: "system",
        category: "security",
        action: "SECURITY_CONTROLS_ACTIVE",
        target: "proxy & rls-guard",
        severity: "info",
        status: "success",
        details: "HTTPS headers, Zod validation, and Supabase Auth guard initialized.",
        ipAddress: "127.0.0.1",
      },
    ];
  }
  return globalForAudit.nextorAuditLogs;
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("Could not find the table"))
  );
}

export async function recordAuditEvent(input: NewAuditEventInput): Promise<void> {
  const entry: AuditLogEntry = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    actorId: input.actorId ?? null,
    actorEmail: input.actorEmail.slice(0, 120),
    actorRole: input.actorRole,
    category: input.category,
    action: input.action.slice(0, 80),
    target: (input.target ?? "").slice(0, 160),
    severity: input.severity ?? "info",
    status: input.status ?? "success",
    details: (input.details ?? "").slice(0, 500),
    ipAddress: (input.ipAddress ?? "").slice(0, 64),
  };

  const memoryLogs = getMemoryLogs();
  memoryLogs.unshift(entry);
  if (memoryLogs.length > MAX_MEMORY_LOGS) {
    memoryLogs.length = MAX_MEMORY_LOGS;
  }

  if (!isSupabaseConfigured() || !entry.actorId) return;

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("audit_logs").insert({
      actor_id: entry.actorId,
      actor_email: entry.actorEmail,
      actor_role: entry.actorRole,
      category: entry.category,
      action: entry.action,
      target: entry.target,
      severity: entry.severity,
      status: entry.status,
      details: entry.details,
      ip_address: entry.ipAddress,
    });

    if (error && !isMissingTableError(error)) {
      console.error("Audit log insert error:", error.message);
    }
  } catch {
    // Do not block primary user operation if audit persistence encounters a transient error
  }
}

export async function listAuditLogs(filters?: {
  category?: AuditCategory | "all";
  severity?: AuditSeverity | "all";
  status?: AuditStatus | "all";
  search?: string;
  limit?: number;
}): Promise<{ logs: AuditLogEntry[]; source: "supabase" | "memory" }> {
  const limit = Math.min(250, Math.max(1, filters?.limit ?? 100));
  let allLogs: AuditLogEntry[] = [...getMemoryLogs()];
  let source: "supabase" | "memory" = "memory";

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("audit_logs")
        .select(
          "id, created_at, actor_id, actor_email, actor_role, category, action, target, severity, status, details, ip_address"
        )
        .order("created_at", { ascending: false })
        .limit(limit)
        .returns<AuditRow[]>();

      if (!error && data) {
        source = "supabase";
        if (data.length > 0) {
          allLogs = data.map((row) => ({
            id: row.id,
            createdAt: row.created_at,
            actorId: row.actor_id,
            actorEmail: row.actor_email,
            actorRole: row.actor_role,
            category: row.category,
            action: row.action,
            target: row.target,
            severity: row.severity,
            status: row.status,
            details: row.details,
            ipAddress: row.ip_address,
          }));
        }
      }
    } catch {
      // Fall back to in-memory ring buffer
    }
  }

  const term = filters?.search?.trim().toLowerCase() ?? "";
  const filtered = allLogs.filter((item) => {
    if (
      filters?.category &&
      filters.category !== "all" &&
      item.category !== filters.category
    ) {
      return false;
    }
    if (
      filters?.severity &&
      filters.severity !== "all" &&
      item.severity !== filters.severity
    ) {
      return false;
    }
    if (
      filters?.status &&
      filters.status !== "all" &&
      item.status !== filters.status
    ) {
      return false;
    }
    if (term) {
      const haystack = `${item.actorEmail} ${item.action} ${item.target} ${item.details}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });

  return {
    logs: filtered.slice(0, limit),
    source,
  };
}
