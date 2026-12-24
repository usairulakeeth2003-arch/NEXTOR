
"use client";

import { useEffect, useState } from "react";
import type { Permission, UserRole } from "@/lib/auth/rbac";

interface AdminOverviewResponse {
  adminEmail: string;
  role: UserRole;
  rolePermissions: Record<UserRole, readonly Permission[]>;

  overview: {
    // Five core entity counts
    totalUsers: number;
    totalCareers: number;
    totalSkills: number;
    totalResources: number;
    totalJobs: number;

    // Existing dashboard counts
    totalActiveWorkspaces: number;
    totalBenchmarks: number;
    totalModules: number;

    benchmarks: Array<{
      role: string;
      requiredSkillCount: number;
      skills: string[];
    }>;

    workspaces: Array<{
      userId: string;
      fullName: string;
      email: string;
      targetRole: string;
      skillCount: number;
      completedModules: number;
      savedJobs: number;
      updatedAt: string;
    }>;
  };
}

export default function AdminConsolePage() {
  const [data, setData] =
    useState<AdminOverviewResponse | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json()) as {
            error?: string;
          };

          throw new Error(body.error ?? "Access denied.");
        }

        return (await res.json()) as AdminOverviewResponse;
      })
      .then((payload) => setData(payload))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-medium text-rose-800"
      >
        {error ?? "Unable to load administrator console."}
      </div>
    );
  }

  const additionalStats = [
    {
      label: "Active users",
      value: data.overview.totalActiveWorkspaces,
      color: "text-slate-900",
    },
    {
      label: "Careers",
      value: data.overview.totalBenchmarks,
      color: "text-slate-900",
    },
    {
      label: "Learning Resources",
      value: data.overview.totalModules,
      color: "text-slate-900",
    },
    {
      label: "Job Catalog",
      value: data.overview.totalJobs,
      color: "text-slate-900",
    },
  ];

  return (
    <div className="space-y-7">

      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
          Administrator
        </span>

        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Admin Dashboard
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Overview of users, careers, skills, learning resources and job opportunities.
        </p>
      </div>


      {/* Additional Dashboard Counts */}
<section className="space-y-4">
  <h2 className="text-lg font-bold text-slate-900">
    System Overview
  </h2>

  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
    {additionalStats.map((stat) => (
      <div
        key={stat.label}
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {stat.label}
        </p>

        <p className={`mt-2 text-3xl font-bold ${stat.color}`}>
          {stat.value}
        </p>
      </div>
    ))}
  </div>
</section>

      {/* Active User Workspaces */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">
          Active User Workspaces
        </h2>

        {data.overview.workspaces.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            No user workspaces loaded in memory yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">User</th>
                  <th className="py-2.5 pr-4">Target Role</th>
                  <th className="py-2.5 pr-4">Skills</th>
                  <th className="py-2.5 pr-4">
                    Completed Modules
                  </th>
                  <th className="py-2.5">Saved Jobs</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {data.overview.workspaces.map((ws) => (
                  <tr key={ws.userId}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900">
                        {ws.fullName}
                      </p>

                      <p className="text-xs text-slate-500">
                        {ws.email}
                      </p>
                    </td>

                    <td className="py-3 pr-4 text-slate-700">
                      {ws.targetRole}
                    </td>

                    <td className="py-3 pr-4 font-mono">
                      {ws.skillCount}
                    </td>

                    <td className="py-3 pr-4 font-mono">
                      {ws.completedModules}
                    </td>

                    <td className="py-3 font-mono">
                      {ws.savedJobs}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

    </div>
  );
}
