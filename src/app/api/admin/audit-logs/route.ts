import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  listAuditLogs,
  type AuditCategory,
  type AuditSeverity,
  type AuditStatus,
} from "@/lib/audit/audit-log";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";

const querySchema = z.object({
  category: z
    .enum(["all", "auth", "profile", "learning", "jobs", "admin", "security", "backup"])
    .default("all"),
  severity: z.enum(["all", "info", "warning", "critical"]).default("all"),
  status: z.enum(["all", "success", "denied", "error"]).default("all"),
  search: z.string().trim().max(100).default(""),
  format: z.enum(["json", "csv"]).default("json"),
});

function csvSafeCell(value: string): string {
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  const auth = await requireAuthenticatedUser("admin:overview:read");
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = request.nextUrl;
  const parsed = querySchema.safeParse({
    category: searchParams.get("category") ?? "all",
    severity: searchParams.get("severity") ?? "all",
    status: searchParams.get("status") ?? "all",
    search: searchParams.get("search") ?? "",
    format: searchParams.get("format") ?? "json",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid audit log query filters." },
      { status: 400 }
    );
  }

  const { logs, source } = await listAuditLogs({
    category: parsed.data.category as AuditCategory | "all",
    severity: parsed.data.severity as AuditSeverity | "all",
    status: parsed.data.status as AuditStatus | "all",
    search: parsed.data.search,
    limit: 200,
  });

  if (parsed.data.format === "csv") {
    const header = [
      "ID",
      "Timestamp",
      "Actor Email",
      "Actor Role",
      "Category",
      "Action",
      "Target",
      "Severity",
      "Status",
      "Details",
    ].join(",");

    const rows = logs.map((item) =>
      [
        csvSafeCell(item.id),
        csvSafeCell(item.createdAt),
        csvSafeCell(item.actorEmail),
        csvSafeCell(item.actorRole),
        csvSafeCell(item.category),
        csvSafeCell(item.action),
        csvSafeCell(item.target),
        csvSafeCell(item.severity),
        csvSafeCell(item.status),
        csvSafeCell(item.details),
      ].join(",")
    );

    const csvContent = [header, ...rows].join("\n");
    const dateStamp = new Date().toISOString().slice(0, 10);

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="nextor-audit-logs-${dateStamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json(
    {
      source,
      total: logs.length,
      summary: {
        totalEvents: logs.length,
        successCount: logs.filter((l) => l.status === "success").length,
        deniedOrWarningCount: logs.filter(
          (l) => l.status !== "success" || l.severity !== "info"
        ).length,
        adminOrBackupCount: logs.filter(
          (l) => l.category === "admin" || l.category === "backup"
        ).length,
      },
      logs,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
