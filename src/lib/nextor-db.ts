import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { SystemSettingsInput } from "@/lib/validation/workspace";
import type { UserProfile, UserSkill } from "./types";

interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  location: string;
  current_role: string;
  target_role: string;
  years_experience: number;
  bio: string;
  updated_at: string;
}

interface SkillRow {
  id: string;
  name: string;
  category: UserSkill["category"];
  level: UserSkill["level"];
  score: number;
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("Could not find the table"))
  );
}

/**
 * Fetches the authenticated user's profile and skills using the SSR Supabase
 * client so PostgreSQL Row Level Security (RLS) enforces row ownership.
 * Returns null if Supabase tables have not yet been migrated.
 */
export async function fetchRlsUserProfile(seed: {
  userId: string;
  email?: string;
  fullName?: string;
}): Promise<UserProfile | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data: existingProfile, error: profileErr } = await supabase
    .from("profiles")
    .select(
      "id, full_name, email, location, current_role, target_role, years_experience, bio, updated_at"
    )
    .eq("id", seed.userId)
    .maybeSingle<ProfileRow>();

  if (profileErr) {
    if (isMissingTableError(profileErr)) return null;
    throw new Error(profileErr.message);
  }

  let profileRow = existingProfile;

  // Provision row via RLS-checked insert if user existed before trigger was added
  if (!profileRow) {
    const { data: inserted, error: insertErr } = await supabase
      .from("profiles")
      .insert({
        id: seed.userId,
        full_name: seed.fullName ?? seed.email?.split("@")[0] ?? "NEXTOR User",
        email: seed.email ?? "user@nextor.io",
        role: "user",
      })
      .select(
        "id, full_name, email, location, current_role, target_role, years_experience, bio, updated_at"
      )
      .single<ProfileRow>();

    if (insertErr) {
      if (isMissingTableError(insertErr)) return null;
      throw new Error(insertErr.message);
    }
    profileRow = inserted;
  }

  const { data: skillRows, error: skillsErr } = await supabase
    .from("user_skills")
    .select("id, name, category, level, score")
    .eq("user_id", seed.userId)
    .order("name", { ascending: true })
    .returns<SkillRow[]>();

  if (skillsErr) {
    if (isMissingTableError(skillsErr)) return null;
    throw new Error(skillsErr.message);
  }

  return {
    id: profileRow.id,
    fullName: profileRow.full_name,
    email: profileRow.email,
    location: profileRow.location,
    currentRole: profileRow.current_role,
    targetRole: profileRow.target_role,
    yearsExperience: profileRow.years_experience,
    bio: profileRow.bio,
    skills: skillRows ?? [],
    updatedAt: profileRow.updated_at,
  };
}

export async function saveRlsUserProfile(
  userId: string,
  patch: Partial<UserProfile>
): Promise<UserProfile | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();

  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (patch.fullName !== undefined) updatePayload.full_name = patch.fullName;
  if (patch.email !== undefined) updatePayload.email = patch.email;
  if (patch.location !== undefined) updatePayload.location = patch.location;
  if (patch.currentRole !== undefined) updatePayload.current_role = patch.currentRole;
  if (patch.targetRole !== undefined) updatePayload.target_role = patch.targetRole;
  if (patch.yearsExperience !== undefined)
    updatePayload.years_experience = patch.yearsExperience;
  if (patch.bio !== undefined) updatePayload.bio = patch.bio;

  const { error: updateErr } = await supabase
    .from("profiles")
    .update(updatePayload)
    .eq("id", userId);

  if (updateErr) {
    if (isMissingTableError(updateErr)) return null;
    throw new Error(updateErr.message);
  }

  if (Array.isArray(patch.skills)) {
    const { error: deleteErr } = await supabase
      .from("user_skills")
      .delete()
      .eq("user_id", userId);

    if (deleteErr) {
      if (isMissingTableError(deleteErr)) return null;
      throw new Error(deleteErr.message);
    }

    if (patch.skills.length > 0) {
      const { error: insertSkillsErr } = await supabase
        .from("user_skills")
        .insert(
          patch.skills.map((sk) => ({
            user_id: userId,
            id: sk.id,
            name: sk.name,
            category: sk.category,
            level: sk.level,
            score: sk.score,
            updated_at: new Date().toISOString(),
          }))
        );

      if (insertSkillsErr) {
        if (isMissingTableError(insertSkillsErr)) return null;
        throw new Error(insertSkillsErr.message);
      }
    }
  }

  return fetchRlsUserProfile({ userId });
}

export async function fetchRlsCompletedModules(
  userId: string
): Promise<Set<string> | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("learning_progress")
    .select("module_id, completed")
    .eq("user_id", userId)
    .eq("completed", true)
    .returns<Array<{ module_id: string; completed: boolean }>>();

  if (error) {
    if (isMissingTableError(error)) return null;
    throw new Error(error.message);
  }

  return new Set((data ?? []).map((row) => row.module_id));
}

export async function saveRlsCompletedModule(
  userId: string,
  moduleId: string,
  completed: boolean
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  const supabase = await createClient();
  const { error } = await supabase.from("learning_progress").upsert(
    {
      user_id: userId,
      module_id: moduleId,
      completed,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,module_id" }
  );

  if (error) {
    if (isMissingTableError(error)) return false;
    throw new Error(error.message);
  }

  return true;
}

export async function fetchRlsSavedJobs(
  userId: string
): Promise<Set<string> | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saved_jobs")
    .select("job_id, saved")
    .eq("user_id", userId)
    .eq("saved", true)
    .returns<Array<{ job_id: string; saved: boolean }>>();

  if (error) {
    if (isMissingTableError(error)) return null;
    throw new Error(error.message);
  }

  return new Set((data ?? []).map((row) => row.job_id));
}

export async function saveRlsJobBookmark(
  userId: string,
  jobId: string,
  saved: boolean
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  const supabase = await createClient();
  const { error } = await supabase.from("saved_jobs").upsert(
    {
      user_id: userId,
      job_id: jobId,
      saved,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,job_id" }
  );

  if (error) {
    if (isMissingTableError(error)) return false;
    throw new Error(error.message);
  }

  return true;
}

export interface AdminWorkspaceSummary {
  userId: string;
  fullName: string;
  email: string;
  targetRole: string;
  skillCount: number;
  completedModules: number;
  savedJobs: number;
  updatedAt: string;
}

export async function fetchRlsAdminWorkspaces(): Promise<
  AdminWorkspaceSummary[] | null
> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data: profiles, error: profErr } = await supabase
    .from("profiles")
    .select("id, full_name, email, target_role, updated_at")
    .order("updated_at", { ascending: false })
    .returns<
      Array<{
        id: string;
        full_name: string;
        email: string;
        target_role: string;
        updated_at: string;
      }>
    >();

  if (profErr) {
    if (isMissingTableError(profErr)) return null;
    throw new Error(profErr.message);
  }

  const [skillsRes, progressRes, savedRes] = await Promise.all([
    supabase.from("user_skills").select("user_id"),
    supabase
      .from("learning_progress")
      .select("user_id")
      .eq("completed", true),
    supabase.from("saved_jobs").select("user_id").eq("saved", true),
  ]);

  if (skillsRes.error && isMissingTableError(skillsRes.error)) return null;
  if (progressRes.error && isMissingTableError(progressRes.error)) return null;
  if (savedRes.error && isMissingTableError(savedRes.error)) return null;

  const countByUser = (rows: Array<{ user_id: string }> | null) => {
    const counts = new Map<string, number>();
    for (const row of rows ?? []) {
      counts.set(row.user_id, (counts.get(row.user_id) ?? 0) + 1);
    }
    return counts;
  };

  const skillCounts = countByUser(
    (skillsRes.data as Array<{ user_id: string }> | null) ?? null
  );
  const completedCounts = countByUser(
    (progressRes.data as Array<{ user_id: string }> | null) ?? null
  );
  const savedCounts = countByUser(
    (savedRes.data as Array<{ user_id: string }> | null) ?? null
  );

  return (profiles ?? []).map((p) => ({
    userId: p.id,
    fullName: p.full_name,
    email: p.email,
    targetRole: p.target_role,
    skillCount: skillCounts.get(p.id) ?? 0,
    completedModules: completedCounts.get(p.id) ?? 0,
    savedJobs: savedCounts.get(p.id) ?? 0,
    updatedAt: p.updated_at,
  }));
}

export const DEFAULT_SYSTEM_SETTINGS: SystemSettingsInput = {
  appName: "NEXTOR",
  description:
    "A Web-Based Career Recommendation System for Skill-Gap Identification and Career Development.",
  contactEmail: "adminnextor@gmail.com",
  language: "English",
  registrationEnabled: true,
  emailVerification: true,
  adminApproval: false,
  defaultRole: "user",
  sessionTimeout: "30",
  maxLoginAttempts: 10,
  accountLockout: true,
  strongPassword: true,
  maintenanceMode: false,
  maintenanceMessage:
    "NEXTOR is currently under maintenance. Please try again later.",
};

const globalForSettings = globalThis as unknown as {
  nextorSystemSettings?: SystemSettingsInput;
};

export async function fetchRlsSystemSettings(): Promise<{
  settings: SystemSettingsInput;
  storage: "supabase" | "memory";
}> {
  if (!isSupabaseConfigured()) {
    return {
      settings: structuredClone(
        globalForSettings.nextorSystemSettings ?? DEFAULT_SYSTEM_SETTINGS
      ),
      storage: "memory",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("system_settings")
    .select("settings")
    .eq("id", "default")
    .maybeSingle<{ settings: Partial<SystemSettingsInput> }>();

  if (error) {
    if (isMissingTableError(error)) {
      return {
        settings: structuredClone(
          globalForSettings.nextorSystemSettings ?? DEFAULT_SYSTEM_SETTINGS
        ),
        storage: "memory",
      };
    }
    throw new Error(error.message);
  }

  if (!data?.settings) {
    return {
      settings: structuredClone(
        globalForSettings.nextorSystemSettings ?? DEFAULT_SYSTEM_SETTINGS
      ),
      storage: "supabase",
    };
  }

  return {
    settings: { ...DEFAULT_SYSTEM_SETTINGS, ...data.settings },
    storage: "supabase",
  };
}

export async function saveRlsSystemSettings(
  userId: string,
  settings: SystemSettingsInput
): Promise<{
  settings: SystemSettingsInput;
  storage: "supabase" | "memory";
}> {
  globalForSettings.nextorSystemSettings = structuredClone(settings);

  if (!isSupabaseConfigured()) {
    return { settings: structuredClone(settings), storage: "memory" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("system_settings").upsert(
    {
      id: "default",
      settings,
      updated_by: userId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (error) {
    if (isMissingTableError(error)) {
      return { settings: structuredClone(settings), storage: "memory" };
    }
    throw new Error(error.message);
  }

  return { settings: structuredClone(settings), storage: "supabase" };
}
