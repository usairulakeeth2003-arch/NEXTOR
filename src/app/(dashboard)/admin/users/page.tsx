
"use client";

import { useEffect, useMemo, useState } from "react";

interface UserRecord {
  id: string;
  full_name: string | null;
  email: string | null;
  location: string | null;
  current_role: string | null;
  target_role: string | null;
  years_experience: number | null;
  role: string | null;
  updated_at: string | null;
}

interface UsersResponse {
  users: UserRecord[];
  totalUsers: number;
}

type RoleFilter = "all" | "admin" | "user";

export default function UserManagementPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);

  useEffect(() => {
    async function fetchUsers() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/admin/users", {
          method: "GET",
          cache: "no-store",
        });

        const contentType = response.headers.get("content-type");

        if (!contentType?.includes("application/json")) {
          throw new Error(
            `The users API returned an unexpected response (HTTP ${response.status}). Check that the API route exists.`
          );
        }

        const result: UsersResponse & { error?: string } =
          await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Failed to load registered users.");
        }

        setUsers(result.users ?? []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchUsers();
  }, []);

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

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          User Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          View and manage registered NEXTOR user information.
        </p>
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
              onClick={() => window.location.reload()}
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
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-4 py-3 font-semibold">User ID</th>
                  <th className="px-4 py-3 font-semibold">Full Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Current Role</th>
                  <th className="px-4 py-3 font-semibold">Target Career</th>
                  <th className="px-4 py-3 font-semibold">Experience</th>
                  <th className="px-4 py-3 font-semibold">Account Role</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => {
                  const accountRole = (
                    user.role ?? "user"
                  ).toLowerCase();

                  return (
                    <tr
                      key={user.id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {user.id}
                      </td>

                      <td className="px-4 py-3 font-medium text-slate-900">
                        {user.full_name || "Not provided"}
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
                        <button
                          type="button"
                          onClick={() => setSelectedUser(user)}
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
          onClick={() => setSelectedUser(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-details-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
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
                onClick={() => setSelectedUser(null)}
                aria-label="Close user details"
                className="rounded-lg px-3 py-1 text-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                &times;
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  User ID
                </p>
                <p className="mt-1 break-all font-mono text-sm text-slate-900">
                  {selectedUser.id}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Full Name
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {selectedUser.full_name || "Not provided"}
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
                  Last Updated
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {formatDate(selectedUser.updated_at)}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
