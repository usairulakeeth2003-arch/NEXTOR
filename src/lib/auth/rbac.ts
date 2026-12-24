import type { User } from "@supabase/supabase-js";

export type UserRole = "admin" | "user";

export type Permission =
  | "profile:read"
  | "profile:write"
  | "skill_gap:read"
  | "learning_pathway:read"
  | "learning_pathway:write"
  | "job_recommendations:read"
  | "job_recommendations:write"
  | "admin:overview:read"
  | "admin:roles:manage";

const USER_PERMISSIONS: readonly Permission[] = [
  "profile:read",
  "profile:write",
  "skill_gap:read",
  "learning_pathway:read",
  "learning_pathway:write",
  "job_recommendations:read",
  "job_recommendations:write",
];

const ADMIN_PERMISSIONS: readonly Permission[] = [
  ...USER_PERMISSIONS,
  "admin:overview:read",
  "admin:roles:manage",
];

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  user: USER_PERMISSIONS,
  admin: ADMIN_PERMISSIONS,
};

function getAdminEmailAllowlist(): Set<string> {
  const raw = process.env.NEXTOR_ADMIN_EMAILS ?? "";
  return new Set(
    raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
}

/**
 * Resolves role strictly from server-controlled app_metadata or server env allowlist.
 * Never reads user_metadata because end users can mutate user_metadata themselves.
 */
export function resolveUserRole(user: User): UserRole {
  const appRole = user.app_metadata?.role;
  if (appRole === "admin") {
    return "admin";
  }

  const email = user.email?.trim().toLowerCase();
  if (email && getAdminEmailAllowlist().has(email)) {
    return "admin";
  }

  return "user";
}

export function getPermissionsForRole(role: UserRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
