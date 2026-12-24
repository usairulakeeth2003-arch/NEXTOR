"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SkillGapItem, SkillGapReport } from "@/lib/types";

const PRIORITY_STYLES: Record<SkillGapItem["priority"], string> = {
  Critical: "bg-rose-50 text-rose-700 ring-rose-200",
  High: "bg-amber-50 text-amber-700 ring-amber-200",
  Moderate: "bg-sky-50 text-sky-700 ring-sky-200",
  Met: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export default function SkillGapPage() {
  const [report, setReport] = useState<SkillGapReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "GAPS" | "MET">("ALL");

  useEffect(() => {
    fetch("/api/skill-gap")
      .then((res) => res.json())
      .then((data: SkillGapReport) => setReport(data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !report) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  const visibleItems = report.items.filter((item) => {
    if (filter === "GAPS") return item.gap > 0;
    if (filter === "MET") return item.gap === 0;
    return true;
  });

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <div>
          <span className="inline-flex items-center rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-cyan-200">
            02 · Skill Gap Identification
          </span>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Competency &amp; Gap Diagnostics
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Benchmarking your profile skills against{" "}
            <span className="font-semibold text-slate-900">
              {report.targetRole}
            </span>
            .
          </p>
        </div>
      </div>

      {/* Readiness Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Role Readiness
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-indigo-600">
              {report.overallReadiness}%
            </span>
            <span className="text-xs text-slate-500">benchmark match</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500"
              style={{ width: `${report.overallReadiness}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Skills Meeting Benchmark
          </p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600">
            {report.proficientCount}{" "}
            <span className="text-base font-semibold text-slate-400">
              / {report.totalRequired}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Ready for production roles</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Identified Skill Gaps
          </p>
          <p className="mt-2 text-3xl font-extrabold text-amber-600">
            {report.gapsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Targeted in your Learning Pathway
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          {(
            [
              { key: "ALL", label: `All (${report.items.length})` },
              { key: "GAPS", label: `Gaps Only (${report.gapsCount})` },
              { key: "MET", label: `Proficient (${report.proficientCount})` },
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

        <Link
          href="/profile"
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Update skills in Profile →
        </Link>
      </div>

      {/* Gap Matrix */}
      <div className="space-y-3">
        {visibleItems.map((item) => (
          <div
            key={item.skillName}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-base font-bold text-slate-900">
                    {item.skillName}
                  </h2>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${PRIORITY_STYLES[item.priority]}`}
                  >
                    {item.priority === "Met" ? "Benchmark Met" : `${item.priority} Priority`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Category: {item.category} · Status: {item.status}
                </p>
              </div>

              <div className="flex items-center gap-5 text-sm">
                <div className="text-right">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    Current
                  </p>
                  <p className="font-mono font-bold text-slate-900">
                    {item.currentScore}%
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    Required
                  </p>
                  <p className="font-mono font-bold text-indigo-600">
                    {item.requiredScore}%
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    Gap
                  </p>
                  <p
                    className={`font-mono font-bold ${
                      item.gap > 0 ? "text-rose-600" : "text-emerald-600"
                    }`}
                  >
                    {item.gap > 0 ? `-${item.gap}%` : "0%"}
                  </p>
                </div>
              </div>
            </div>

            {/* Dual Visual Bar */}
            <div className="relative mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100">
              {/* Target benchmark marker */}
              <div
                title={`Required: ${item.requiredScore}%`}
                style={{ left: `${item.requiredScore}%` }}
                className="absolute inset-y-0 z-10 w-0.5 bg-slate-900/70"
              />
              {/* Current score fill */}
              <div
                className={`h-full rounded-full transition-all ${
                  item.gap === 0
                    ? "bg-emerald-500"
                    : item.gap >= 30
                    ? "bg-rose-500"
                    : "bg-indigo-500"
                }`}
                style={{ width: `${item.currentScore}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
