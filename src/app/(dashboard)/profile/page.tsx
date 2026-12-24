"use client";

import { useEffect, useState } from "react";
import { SkillLevel, UserProfile, UserSkill } from "@/lib/types";
import {
  addSkillInputSchema,
  updateProfileSchema,
} from "@/lib/validation/workspace";

interface ProfileResponse {
  profile: UserProfile;
  availableTargetRoles: string[];
}

const CATEGORIES: UserSkill["category"][] = [
  "Frontend",
  "Backend",
  "Data & AI",
  "Cloud & DevOps",
  "Core CS",
];

function scoreToLevel(score: number): SkillLevel {
  if (score >= 85) return "Expert";
  if (score >= 70) return "Advanced";
  if (score >= 50) return "Intermediate";
  return "Beginner";
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [targetRoles, setTargetRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillCategory, setNewSkillCategory] =
    useState<UserSkill["category"]>("Backend");
  const [newSkillScore, setNewSkillScore] = useState(65);

  useEffect(() => {
    fetch("/api/profile")
      .then((res) => res.json())
      .then((data: ProfileResponse) => {
        setProfile(data.profile);
        setTargetRoles(data.availableTargetRoles);
      })
      .finally(() => setLoading(false));
  }, []);

  async function saveProfile(updated: UserProfile, message = "Profile saved to Next.js backend.") {
    setErrorNotice(null);
    setNotice(null);

    const payload = {
      fullName: updated.fullName,
      email: updated.email,
      location: updated.location,
      currentRole: updated.currentRole,
      targetRole: updated.targetRole,
      yearsExperience: updated.yearsExperience,
      bio: updated.bio,
      skills: updated.skills,
    };

    const validated = updateProfileSchema.safeParse(payload);
    if (!validated.success) {
      const flat = validated.error.flatten();
      const firstFieldError = Object.values(flat.fieldErrors).flat()[0];
      setErrorNotice(
        firstFieldError ?? flat.formErrors[0] ?? "Please fix invalid profile fields."
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.data),
      });
      if (!res.ok) {
        const errBody = (await res.json()) as {
          error?: string;
          details?: Record<string, string[]>;
        };
        const firstDetail = errBody.details
          ? Object.values(errBody.details).flat()[0]
          : undefined;
        throw new Error(firstDetail ?? errBody.error ?? "Failed to save profile");
      }
      const data = (await res.json()) as ProfileResponse;
      setProfile(data.profile);
      setNotice(message);
    } catch (err) {
      setErrorNotice(
        err instanceof Error ? err.message : "Could not save changes. Please retry."
      );
    } finally {
      setSaving(false);
    }
  }

  function handleFieldChange<K extends keyof UserProfile>(
    field: K,
    value: UserProfile[K]
  ) {
    if (!profile) return;
    setProfile({ ...profile, [field]: value });
  }

  function handleSkillScoreChange(skillId: string, score: number) {
    if (!profile) return;
    const clamped = Math.max(0, Math.min(100, score));
    const nextSkills = profile.skills.map((sk) =>
      sk.id === skillId
        ? { ...sk, score: clamped, level: scoreToLevel(clamped) }
        : sk
    );
    setProfile({ ...profile, skills: nextSkills });
  }

  function handleRemoveSkill(skillId: string) {
    if (!profile) return;
    const updated = {
      ...profile,
      skills: profile.skills.filter((s) => s.id !== skillId),
    };
    setProfile(updated);
    void saveProfile(updated, "Skill removed and benchmarks recalculated.");
  }

  function handleAddSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setErrorNotice(null);

    const validatedSkill = addSkillInputSchema.safeParse({
      name: newSkillName,
      category: newSkillCategory,
      score: newSkillScore,
    });

    if (!validatedSkill.success) {
      const firstError = Object.values(
        validatedSkill.error.flatten().fieldErrors
      ).flat()[0];
      setErrorNotice(firstError ?? "Invalid skill input.");
      return;
    }

    const trimmed = validatedSkill.data.name;
    const exists = profile.skills.some(
      (s) => s.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setErrorNotice(`"${trimmed}" is already in your skill inventory.`);
      return;
    }

    const createdSkill: UserSkill = {
      id: `sk_${Date.now()}`,
      name: trimmed,
      category: validatedSkill.data.category,
      score: validatedSkill.data.score,
      level: scoreToLevel(validatedSkill.data.score),
    };

    const updated = {
      ...profile,
      skills: [...profile.skills, createdSkill],
    };
    setProfile(updated);
    setNewSkillName("");
    setNewSkillScore(65);
    void saveProfile(updated, `Added "${trimmed}" and updated skill gap analysis.`);
  }

  if (loading || !profile) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  const avgSkillScore =
    profile.skills.length > 0
      ? Math.round(
          profile.skills.reduce((sum, s) => sum + s.score, 0) /
            profile.skills.length
        )
      : 0;

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
            01 · User Profile
          </span>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Profile 
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your career details and skill proficiency. Updates dynamically
            recalculate Skill Gap, Learning Pathway, and Job Recommendations.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void saveProfile(profile)}
          className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 sm:w-auto"
        >
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </div>

      {errorNotice && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {errorNotice}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Target Role
          </p>
          <p className="mt-1.5 text-base font-bold text-slate-900">
            {profile.targetRole}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Tracked Skills
          </p>
          <p className="mt-1.5 text-2xl font-bold text-indigo-600">
            {profile.skills.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Average Proficiency
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {avgSkillScore}%
          </p>
        </div>
      </div>

      {/* Personal & Career Details Form */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Personal &amp; Career Details</h2>
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Full Name
            </label>
            <input
              type="text"
              value={profile.fullName}
              onChange={(e) => handleFieldChange("fullName", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Email Address
            </label>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => handleFieldChange("email", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Current Role
            </label>
            <input
              type="text"
              value={profile.currentRole}
              onChange={(e) => handleFieldChange("currentRole", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Target Career Goal
            </label>
            <select
              value={profile.targetRole}
              onChange={(e) => handleFieldChange("targetRole", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            >
              {targetRoles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Location
            </label>
            <input
              type="text"
              value={profile.location}
              onChange={(e) => handleFieldChange("location", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Years of Experience
            </label>
            <input
              type="number"
              min={0}
              max={40}
              value={profile.yearsExperience}
              onChange={(e) =>
                handleFieldChange("yearsExperience", Number(e.target.value))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Professional Summary
            </label>
            <textarea
              rows={3}
              value={profile.bio}
              onChange={(e) => handleFieldChange("bio", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>
      </section>

      {/* Skills Inventory */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Verified Skill Proficiency</h2>
            <p className="text-xs text-slate-500">
              Adjust sliders and click Save Profile, or add a new skill below.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {profile.skills.map((skill) => (
            <div
              key={skill.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{skill.name}</h3>
                  <p className="text-xs text-slate-500">
                    {skill.category} · {skill.level}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-indigo-700">
                    {skill.score}%
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill.id)}
                    className="rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={skill.score}
                onChange={(e) =>
                  handleSkillScoreChange(skill.id, Number(e.target.value))
                }
                aria-label={`${skill.name} proficiency`}
                className="mt-3 h-2 w-full cursor-pointer accent-indigo-600"
              />
            </div>
          ))}
        </div>

        {/* Add Skill Form */}
        <form
          onSubmit={handleAddSkill}
          className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-slate-600">
              Add Skill (e.g., System Design, Docker &amp; CI/CD)
            </label>
            <input
              type="text"
              placeholder="Skill name..."
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-slate-600">
              Category
            </label>
            <select
              value={newSkillCategory}
              onChange={(e) =>
                setNewSkillCategory(e.target.value as UserSkill["category"])
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600">
              Score ({newSkillScore}%)
            </label>
            <input
              type="number"
              min={10}
              max={100}
              value={newSkillScore}
              onChange={(e) => setNewSkillScore(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Add Skill
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
