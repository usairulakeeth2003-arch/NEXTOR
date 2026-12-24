"use client";

import { useEffect, useState } from "react";
import { LearningModule, LearningPathwayData } from "@/lib/types";

const PHASES: LearningModule["phase"][] = [
  "Foundation",
  "Core Mastery",
  "Applied Project",
];

export default function LearningPathwayPage() {
  const [pathway, setPathway] = useState<LearningPathwayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/learning-pathway")
      .then((res) => res.json())
      .then((data: LearningPathwayData) => setPathway(data))
      .finally(() => setLoading(false));
  }, []);

  async function toggleModule(moduleId: string, completed: boolean) {
    setUpdatingId(moduleId);
    try {
      const res = await fetch("/api/learning-pathway", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleId, completed }),
      });
      if (res.ok) {
        const updated = (await res.json()) as LearningPathwayData;
        setPathway(updated);
      }
    } finally {
      setUpdatingId(null);
    }
  }

  if (loading || !pathway) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  const completionPct =
    pathway.totalModules > 0
      ? Math.round((pathway.completedModules / pathway.totalModules) * 100)
      : 0;

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <div>
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
            03 · Learning Pathway
          </span>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Personalized Learning Roadmap
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Curated sequence to close skill gaps for{" "}
            <span className="font-semibold text-slate-900">
              {pathway.targetRole}
            </span>
            .
          </p>
        </div>
      </div>

      {/* Progress Overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Pathway Completion
          </p>
          <p className="mt-1.5 text-3xl font-extrabold text-emerald-600">
            {completionPct}%
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Modules Completed
          </p>
          <p className="mt-1.5 text-3xl font-extrabold text-slate-900">
            {pathway.completedModules}{" "}
            <span className="text-base font-semibold text-slate-400">
              / {pathway.totalModules}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Estimated Study Remaining
          </p>
          <p className="mt-1.5 text-3xl font-extrabold text-indigo-600">
            {pathway.estimatedHoursRemaining}h
          </p>
        </div>
      </div>

      {/* Phased Modules */}
      <div className="space-y-8">
        {PHASES.map((phase) => {
          const phaseModules = pathway.modules.filter((m) => m.phase === phase);
          if (phaseModules.length === 0) return null;

          return (
            <section key={phase} className="space-y-3">
              <div className="flex items-center gap-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                  Phase: {phase}
                </h2>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <div className="grid grid-cols-1 gap-4">
                {phaseModules.map((mod) => (
                  <div
                    key={mod.id}
                    className={`rounded-2xl border p-5 transition shadow-xs ${
                      mod.completed
                        ? "border-emerald-200 bg-emerald-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                            Target: {mod.skillTarget}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {mod.difficulty}
                          </span>
                          <span className="text-xs font-medium text-slate-500">
                            {mod.durationHours} hours · {mod.provider}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900">
                          {mod.title}
                        </h3>
                        <p className="text-sm text-slate-600">{mod.description}</p>
                      </div>

                      <button
                        type="button"
                        disabled={updatingId === mod.id}
                        onClick={() => void toggleModule(mod.id, !mod.completed)}
                        className={`min-h-[42px] w-full shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition disabled:opacity-60 sm:w-auto ${
                          mod.completed
                            ? "border border-emerald-300 bg-emerald-600 text-white hover:bg-emerald-700"
                            : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                        }`}
                      >
                        {updatingId === mod.id
                          ? "Updating..."
                          : mod.completed
                          ? "✓ Completed"
                          : "Mark Complete"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
