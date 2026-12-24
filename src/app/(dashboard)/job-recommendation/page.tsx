"use client";

import { useEffect, useState } from "react";
import { JobRecommendationItem, JobRecommendationsData } from "@/lib/types";

type WorkFilter = "ALL" | "Remote" | "Hybrid" | "SAVED";

export default function JobRecommendationPage() {
  const [data, setData] = useState<JobRecommendationsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<WorkFilter>("ALL");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch("/api/job-recommendations")
      .then((res) => res.json())
      .then((payload: JobRecommendationsData) => setData(payload))
      .finally(() => setLoading(false));
  }, []);

  async function handleToggleSave(job: JobRecommendationItem) {
    setSavingId(job.id);
    try {
      const res = await fetch("/api/job-recommendations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id, saved: !job.saved }),
      });
      if (res.ok) {
        const updated = (await res.json()) as JobRecommendationsData;
        setData(updated);
      }
    } finally {
      setSavingId(null);
    }
  }

  function handleApply(jobId: string) {
    setAppliedIds((prev) => new Set(prev).add(jobId));
  }

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  const filteredJobs = data.jobs.filter((job) => {
    if (filter === "SAVED") return job.saved;
    if (filter === "Remote" || filter === "Hybrid") return job.workMode === filter;
    return true;
  });

  const savedCount = data.jobs.filter((j) => j.saved).length;

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <span className="inline-flex items-center rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200">
          04 · Job Recommendation
        </span>
        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Job Recommendations
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Ranked opportunities aligned with your verified skill inventory and goal of{" "}
          <span className="font-semibold text-slate-900">{data.targetRole}</span>.
        </p>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          {(
            [
              { key: "ALL", label: `All Roles (${data.jobs.length})` },
              { key: "Remote", label: "Remote" },
              { key: "Hybrid", label: "Hybrid" },
              { key: "SAVED", label: `Saved (${savedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === tab.key
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500">
          Sorted by highest skill compatibility
        </p>
      </div>

      {/* Job Cards */}
      {filteredJobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No jobs match the selected filter. Try switching back to All Roles.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredJobs.map((job) => {
            const isApplied = appliedIds.has(job.id);
            return (
              <article
                key={job.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-200"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-bold text-slate-900">
                        {job.title}
                      </h2>
                      <span className="rounded-full bg-indigo-50 px-3 py-0.5 font-mono text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">
                        {job.matchPercentage}% Match
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-700">
                      {job.company} · {job.location} ·{" "}
                      <span className="text-slate-500">{job.workMode}</span>
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-sm font-bold text-slate-900">
                      {job.salaryRange}
                    </p>
                    <p className="text-xs text-slate-400">Posted {job.postedAgo}</p>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {job.summary}
                </p>

                {/* Skill Alignment */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {job.matchedSkills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200"
                    >
                      ✓ {sk}
                    </span>
                  ))}
                  {job.missingSkills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200"
                    >
                      Gap: {sk}
                    </span>
                  ))}
                </div>

                {/* Actions */}
                <div className="mt-5 flex flex-col gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
                  <button
                    type="button"
                    disabled={savingId === job.id}
                    onClick={() => void handleToggleSave(job)}
                    className={`min-h-[42px] w-full rounded-xl border px-4 py-2 text-xs font-semibold transition sm:w-auto ${
                      job.saved
                        ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {job.saved ? "★ Saved" : "☆ Save Role"}
                  </button>

                  <button
                    type="button"
                    disabled={isApplied}
                    onClick={() => handleApply(job.id)}
                    className={`min-h-[42px] w-full rounded-xl px-5 py-2 text-xs font-semibold transition sm:w-auto ${
                      isApplied
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-900 text-white hover:bg-slate-800"
                    }`}
                  >
                    {isApplied ? "Application Submitted ✓" : "Apply Now"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
