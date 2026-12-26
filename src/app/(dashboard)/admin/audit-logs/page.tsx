"use client";

import { useEffect, useState } from "react";
import type {
  AuditCategory,
  AuditLogEntry,
  AuditSeverity,
  AuditStatus,
} from "@/lib/audit/audit-log";

interface AuditLogsResponse {
  source: "supabase" | "memory";
  total: number;
  summary: {
    totalEvents: number;
    successCount: number;
    deniedOrWarningCount: number;
    adminOrBackupCount: number;
  };
  logs: AuditLogEntry[];
  error?: string;
}

const SEVERITY_BADGES: Record<AuditSeverity, string> = {
  info: "bg-slate-100 text-slate-700 ring-slate-200",
  warning: "bg-amber-50 text-amber-800 ring-amber-200",
  critical: "bg-rose-50 text-rose-700 ring-rose-200",
};

const STATUS_BADGES: Record<AuditStatus, string> = {
  success: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  denied: "bg-rose-50 text-rose-700 ring-rose-200",
  error: "bg-amber-50 text-amber-800 ring-amber-200",
};

const CATEGORY_LABELS: Record<AuditCategory, string> = {
  auth: "Auth",
  profile: "Profile",
  learning: "Learning",
  jobs: "Jobs",
  admin: "Admin",
  security: "Security",
  backup: "Backup",
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [summary, setSummary] = useState({
    totalEvents: 0,
    successCount: 0,
    deniedOrWarningCount: 0,
    adminOrBackupCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<AuditCategory | "all">("all");
  const [severity, setSeverity] = useState<AuditSeverity | "all">("all");
  const [status, setStatus] = useState<AuditStatus | "all">("all");
  const [refreshTick, setRefreshTick] = useState(0);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      category,
      severity,
      status,
      search: search.trim(),
    });

    fetch(`/api/admin/audit-logs?${params.toString()}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const payload = (await res.json()) as AuditLogsResponse;
        if (!res.ok) {
          throw new Error(payload.error ?? "Failed to load audit logs.");
        }
        return payload;
      })
      .then((payload) => {
        if (!active) return;
        setError(null);
        setLogs(payload.logs ?? []);
        if (payload.summary) {
          setSummary(payload.summary);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Unable to load audit logs."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, severity, status, search, refreshTick]);

  function handleRefresh() {
    setLoading(true);
    setRefreshTick((n) => n + 1);
  }

  useEffect(() => {
    if (!selectedLog) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedLog(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedLog]);

  function formatTimestamp(iso: string) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString();
  }

  const csvExportHref = `/api/admin/audit-logs?${new URLSearchParams({
    category,
    severity,
    status,
    search: search.trim(),
    format: "csv",
  }).toString()}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Administrator · Audit &amp; Compliance
          </span>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Audit Log
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review system activities, security events, administrative actions, and user records.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Refresh
          </button>
          <a
            href={csvExportHref}
            download
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
          >
            Export CSV
          </a>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Events
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "..." : summary.totalEvents}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Successful Actions
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {loading ? "..." : summary.successCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Warnings &amp; Denied
          </p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {loading ? "..." : summary.deniedOrWarningCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Admin &amp; Backup Events
          </p>
          <p className="mt-2 text-3xl font-bold text-indigo-600">
            {loading ? "..." : summary.adminOrBackupCount}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      {/* Filter Controls & Audit Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="grid grid-cols-1 gap-3 pb-5 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actor, action, target, or details..."
            aria-label="Search audit logs"
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as AuditCategory | "all")}
            aria-label="Filter by category"
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="all">All Categories</option>
            <option value="auth">Authentication</option>
            <option value="profile">Profile</option>
            <option value="learning">Learning Pathway</option>
            <option value="jobs">Job Recommendations</option>
            <option value="admin">Administration</option>
            <option value="security">Security</option>
            <option value="backup">Backup</option>
          </select>

          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as AuditSeverity | "all")}
            aria-label="Filter by severity"
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="all">All Severities</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as AuditStatus | "all")}
            aria-label="Filter by status"
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="success">Success</option>
            <option value="denied">Denied</option>
            <option value="error">Error</option>
          </select>
        </div>

        {loading ? (
          <div className="space-y-3">
            <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
          </div>
        ) : logs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">
            No audit records match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Timestamp</th>
                  <th className="py-3 pr-4">Actor</th>
                  <th className="py-3 pr-4">Category</th>
                  <th className="py-3 pr-4">Action &amp; Target</th>
                  <th className="py-3 pr-4">Severity</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap py-3.5 pr-4 font-mono text-xs text-slate-600">
                      {formatTimestamp(item.createdAt)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-slate-900">
                        {item.actorEmail}
                      </p>
                      <p className="text-[11px] uppercase tracking-wider text-slate-500">
                        {item.actorRole}
                      </p>
                    </td>
                    <td className="whitespace-nowrap py-3.5 pr-4">
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {CATEGORY_LABELS[item.category]}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-mono text-xs font-semibold text-slate-900">
                        {item.action}
                      </p>
                      {item.target && (
                        <p className="mt-0.5 truncate max-w-[220px] text-xs text-slate-500">
                          {item.target}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap py-3.5 pr-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${
                          SEVERITY_BADGES[item.severity]
                        }`}
                      >
                        {item.severity}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3.5 pr-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${
                          STATUS_BADGES[item.status]
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(item)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Event Inspection Modal */}
      {selectedLog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="audit-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2
                  id="audit-detail-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Audit Record Details
                </h2>
                <p className="mt-0.5 font-mono text-xs text-slate-500">
                  {selectedLog.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-3 gap-2">
                <dt className="font-medium text-slate-500">Timestamp</dt>
                <dd className="col-span-2 font-mono text-xs text-slate-900">
                  {formatTimestamp(selectedLog.createdAt)}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <dt className="font-medium text-slate-500">Actor</dt>
                <dd className="col-span-2 text-slate-900">
                  {selectedLog.actorEmail}{" "}
                  <span className="text-xs uppercase text-slate-500">
                    ({selectedLog.actorRole})
                  </span>
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <dt className="font-medium text-slate-500">Actor ID</dt>
                <dd className="col-span-2 break-all font-mono text-xs text-slate-700">
                  {selectedLog.actorId ?? "system"}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <dt className="font-medium text-slate-500">Action</dt>
                <dd className="col-span-2 font-mono text-xs font-semibold text-slate-900">
                  {selectedLog.action}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <dt className="font-medium text-slate-500">Target</dt>
                <dd className="col-span-2 break-all text-slate-800">
                  {selectedLog.target || "—"}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <dt className="font-medium text-slate-500">Severity / Status</dt>
                <dd className="col-span-2 capitalize text-slate-900">
                  {selectedLog.severity} · {selectedLog.status}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <dt className="font-medium text-slate-500">Summary</dt>
                <dd className="col-span-2 text-slate-700">
                  {selectedLog.details || "No additional details recorded."}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
