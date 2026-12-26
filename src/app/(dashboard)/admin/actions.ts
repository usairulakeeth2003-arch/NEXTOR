"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { createClient } from "@/lib/supabase/server";

const updateRoleSchema = z.object({
  userId: z.string().uuid("Invalid user ID."),
  role: z.enum(["user", "admin"]),
});

const suspendUserSchema = z.object({
  userId: z.string().uuid("Invalid user ID."),
  status: z.enum(["active", "suspended"]),
});

const deleteUserSchema = z.object({
  userId: z.string().uuid("Invalid user ID."),
});

export async function updateUserRole(formData: FormData) {
  const auth = await requireAuthenticatedUser("admin:roles:manage");
  if (auth.errorResponse) {
    throw new Error("Forbidden: Administrator privileges required.");
  }

  const parsed = updateRoleSchema.safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
  });
  if (!parsed.success) {
    throw new Error("Invalid role update parameters.");
  }

  if (parsed.data.userId === auth.user.id && parsed.data.role !== "admin") {
    throw new Error("Administrators cannot demote their own active session.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.userId);

  if (error) {
    throw new Error(`Unable to update user role: ${error.message}`);
  }

  await recordAuditEvent({
    actorId: auth.user.id,
    actorEmail: auth.user.email ?? "admin@nextor.io",
    actorRole: auth.role,
    category: "admin",
    action: "USER_ROLE_UPDATED",
    target: parsed.data.userId,
    severity: parsed.data.role === "admin" ? "critical" : "warning",
    status: "success",
    details: `Changed user ${parsed.data.userId} role to "${parsed.data.role}".`,
  });

  revalidatePath("/admin/users");
}

export async function suspendUser(formData: FormData) {
  const auth = await requireAuthenticatedUser("admin:roles:manage");
  if (auth.errorResponse) {
    throw new Error("Forbidden: Administrator privileges required.");
  }

  const parsed = suspendUserSchema.safeParse({
    userId: formData.get("userId"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    throw new Error("Invalid status update parameters.");
  }

  if (parsed.data.userId === auth.user.id && parsed.data.status === "suspended") {
    throw new Error("Administrators cannot suspend their own account.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ status: parsed.data.status, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.userId);

  if (error) {
    throw new Error(`Unable to update account status: ${error.message}`);
  }

  await recordAuditEvent({
    actorId: auth.user.id,
    actorEmail: auth.user.email ?? "admin@nextor.io",
    actorRole: auth.role,
    category: "admin",
    action: "USER_STATUS_UPDATED",
    target: parsed.data.userId,
    severity: parsed.data.status === "suspended" ? "warning" : "info",
    status: "success",
    details: `Updated user ${parsed.data.userId} account status to "${parsed.data.status}".`,
  });

  revalidatePath("/admin/users");
}

export async function deleteUser(formData: FormData) {
  const auth = await requireAuthenticatedUser("admin:roles:manage");
  if (auth.errorResponse) {
    throw new Error("Forbidden: Administrator privileges required.");
  }

  const parsed = deleteUserSchema.safeParse({
    userId: formData.get("userId"),
  });
  if (!parsed.success) {
    throw new Error("Invalid user ID.");
  }

  if (parsed.data.userId === auth.user.id) {
    throw new Error("Administrators cannot delete their own account.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .delete()
    .eq("id", parsed.data.userId);

  if (error) {
    throw new Error(`Unable to delete user profile: ${error.message}`);
  }

  await recordAuditEvent({
    actorId: auth.user.id,
    actorEmail: auth.user.email ?? "admin@nextor.io",
    actorRole: auth.role,
    category: "admin",
    action: "USER_DELETED",
    target: parsed.data.userId,
    severity: "critical",
    status: "success",
    details: `Deleted profile record for user ${parsed.data.userId}.`,
  });

  revalidatePath("/admin/users");
}
