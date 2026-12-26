"use client";

import { useEffect, useMemo, useState } from "react";
import {
  deleteUser,
  suspendUser,
  updateUserRole,
} from "@/app/(dashboard)/admin/actions";

interface UserRecord {
  id: string;
  full_name: string | null;
  email: string | null;
  location: string | null;
  current_role: string | null;
  target_role: string | null;
  years_experience: number | null;
  role: string | null;
  status?: string | null;
  updated_at: string | null;
}

interface UsersResponse {
  source?: "supabase" | "memory";
  users: UserRecord[];
  totalUsers: number;
}

type RoleFilter = "all" | "admin" | "user";

export default function UserManagementPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [source, setSource] = useState<"supabase" | "memory">("supabase");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [actionBusy, setActionBusy] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/admin/users", {
      method: "GET",
      cache: "no-store",
    })
      .then(async (response) => {
        const contentType = response.headers.get("content-type");
        if (!contentType?.includes("application/json")) {
          throw new Error(
            `The users API returned an unexpected response (HTTP ${response.status}).`
          );
        }

        const result: UsersResponse & { error?: string } =
          await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Failed to load registered users.");
        }

        return result;
      })
      .then((result) => {
        if (!active) return;
        setError("");
        setSource(result.source ?? "supabase");
        setUsers(result.users ?? []);
        setSelectedUser((prev) =>
          prev ? result.users.find((u) => u.id === prev.id) ?? null : null
        );
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshTick]);

  useEffect(() => {
    if (!selectedUser) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSelectedUser(null);
        setActionMessage(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedUser]);

  function triggerRefresh() {
    setLoading(true);
    setError("");
    setRefreshTick((n) => n + 1);
  }

  // Search users by full name or email and filter by account role.
  const filteredUsers = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !searchTerm ||
        (user.full_name ?? "").toLowerCase().includes(searchTerm) ||
        (user.email ?? "").toLowerCase().includes(searchTerm);

      const normalizedRole = (user.role ?? "user").toLowerCase();

      const matchesRole =
        roleFilter === "all" || normalizedRole === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const adminCount = users.filter(
    (user) => (user.role ?? "user").toLowerCase() === "admin"
  ).length;

  const regularUserCount = users.length - adminCount;

  function formatShortId(id: string) {
    return id.length > 8 ? id.slice(0, 8) : id;
  }

  function getDisplayName(user: UserRecord) {
    if ((user.role ?? "user").toLowerCase() === "admin") {
      return "Admin";
    }
    return user.full_name || "Not provided";
  }

  function formatExperience(years: number | null) {
    if (years === null || years === undefined) {
      return "Not provided";
    }

    return `${years} ${years === 1 ? "year" : "years"}`;
  }

  function formatDate(date: string | null) {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleDateString();
  }

  async function handleRoleChange(userId: string, nextRole: "admin" | "user") {
    setActionBusy(true);
    setActionMessage(null);
    try {
      const fd = new FormData();
      fd.set("userId", userId);
      fd.set("role", nextRole);
      await updateUserRole(fd);
      setActionMessage({
        type: "success",
        text: `Updated account role to "${nextRole}".`,
      });
      triggerRefresh();
    } catch (err) {
      setActionMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update role.",
      });
    } finally {
      setActionBusy(false);
    }
  }

  async function handleStatusToggle(
    userId: string,
    nextStatus: "active" | "suspended"
  ) {
    setActionBusy(true);
    setActionMessage(null);
    try {
      const fd = new FormData();
      fd.set("userId", userId);
      fd.set("status", nextStatus);
      await suspendUser(fd);
      setActionMessage({
        type: "success",
        text: `Account status changed to "${nextStatus}".`,
      });
      triggerRefresh();
    } catch (err) {
      setActionMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update status.",
      });
    } finally {
      setActionBusy(false);
    }
  }

  async function handleDeleteUser(userId: string) {
    setActionBusy(true);
    setActionMessage(null);
    try {
      const fd = new FormData();
      fd.set("userId", userId);
      await deleteUser(fd);
      setSelectedUser(null);
      triggerRefresh();
    } catch (err) {
      setActionMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete user.",
      });
    } finally {
      setActionBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            User Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View and manage registered NEXTOR user information.
          </p>
        </div>
        <button
          type="button"
          onClick={triggerRefresh}
          disabled={loading}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
        >
          {loading ? "Refreshing..." : "Refresh Users"}
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">
            Total Registered Users
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "..." : users.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">
            Administrator Accounts
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "..." : adminCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">
            Regular User Accounts
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "..." : regularUserCount}
          </p>
        </div>
      </div>

      {/* User list */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-slate-900">
            Registered Users
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter and view registered user accounts.
          </p>
        </div>

        {/* Search and role filter */}
        <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="user-search"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Search Users
            </label>

            <input
              id="user-search"
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or email..."
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="role-filter"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Filter by Account Role
            </label>

            <select
              id="role-filter"
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value as RoleFilter)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">All Account Roles</option>
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
          </div>
        </div>

        {/* Result count */}
        {!loading && !error && (
          <p className="mb-4 text-sm text-slate-500">
            Showing {filteredUsers.length} of {users.length} users
          </p>
        )}

        {/* Loading */}
        {loading && (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-500">
              Loading registered users...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-700">
              Unable to load users
            </p>
            <p className="mt-1 text-sm text-red-600">{error}</p>

            <button
              type="button"
              onClick={triggerRefresh}
              className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty result */}
        {!loading && !error && filteredUsers.length === 0 && (
          <div className="py-12 text-center">
            <p className="font-medium text-slate-700">
              No users found.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search term or account role filter.
            </p>
          </div>
        )}

        {/* Users table */}
        {!loading && !error && filteredUsers.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-4 py-3 font-semibold">User ID</th>
                  <th className="px-4 py-3 font-semibold">Full Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Current Role</th>
                  <th className="px-4 py-3 font-semibold">Target Career</th>
                  <th className="px-4 py-3 font-semibold">Experience</th>
                  <th className="px-4 py-3 font-semibold">Account Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => {
                  const accountRole = (
                    user.role ?? "user"
                  ).toLowerCase();
                  const accountStatus = (
                    user.status ?? "active"
                  ).toLowerCase();

                  return (
                    <tr
                      key={user.id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td
                        title={user.id}
                        className="px-4 py-3 font-mono text-xs text-slate-600"
                      >
                        {formatShortId(user.id)}
                      </td>

                      <td className="px-4 py-3 font-medium text-slate-900">
                        {getDisplayName(user)}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {user.email || "Not provided"}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {user.current_role || "Not provided"}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {user.target_role || "Not provided"}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {formatExperience(user.years_experience)}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            accountRole === "admin"
                              ? "bg-purple-50 text-purple-700"
                              : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {accountRole === "admin" ? "Admin" : "User"}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                            accountStatus === "suspended"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {accountStatus}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => {
                            setActionMessage(null);
                            setSelectedUser(user);
                          }}
                          className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User details modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => {
            setSelectedUser(null);
            setActionMessage(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-details-title"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2
                  id="user-details-title"
                  className="text-xl font-bold text-slate-900"
                >
                  User Details
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Registered account information
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedUser(null);
                  setActionMessage(null);
                }}
                aria-label="Close user details"
                className="rounded-lg px-3 py-1 text-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                &times;
              </button>
            </div>

            {actionMessage && (
              <div
                role="alert"
                className={`mt-4 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                  actionMessage.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {actionMessage.text}
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  User ID
                </p>
                <p
                  title={selectedUser.id}
                  className="mt-1 font-mono text-sm text-slate-900"
                >
                  {formatShortId(selectedUser.id)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Full Name
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {getDisplayName(selectedUser)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Email Address
                </p>
                <p className="mt-1 break-all text-sm font-medium text-slate-900">
                  {selectedUser.email || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Location
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {selectedUser.location || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Current Role
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {selectedUser.current_role || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Target Career
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {selectedUser.target_role || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Years of Experience
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {formatExperience(selectedUser.years_experience)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Account Role
                </p>
                <p className="mt-1 text-sm font-medium capitalize text-slate-900">
                  {selectedUser.role || "User"}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Account Status
                </p>
                <p className="mt-1 text-sm font-medium capitalize text-slate-900">
                  {selectedUser.status || "active"}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Last Updated
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {formatDate(selectedUser.updated_at)}
                </p>
              </div>
            </div>

            {source === "supabase" && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() =>
                      void handleRoleChange(
                        selectedUser.id,
                        (selectedUser.role ?? "user").toLowerCase() === "admin"
                          ? "user"
                          : "admin"
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {(selectedUser.role ?? "user").toLowerCase() === "admin"
                      ? "Set Role: User"
                      : "Promote to Admin"}
                  </button>

                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() =>
                      void handleStatusToggle(
                        selectedUser.id,
                        (selectedUser.status ?? "active").toLowerCase() ===
                          "suspended"
                          ? "active"
                          : "suspended"
                      )
                    }
                    className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
                  >
                    {(selectedUser.status ?? "active").toLowerCase() ===
                    "suspended"
                      ? "Reactivate Account"
                      : "Suspend Account"}
                  </button>

                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleDeleteUser(selectedUser.id)}
                    className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                  >
                    Delete Profile
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedUser(null);
                    setActionMessage(null);
                  }}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                >
                  Close
                </button>
              </div>
            )}

            {source !== "supabase" && (
              <div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUser(null);
                    setActionMessage(null);
                  }}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
