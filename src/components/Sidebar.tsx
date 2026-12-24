
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface NavOption {
  label: string;
  shortLabel: string;
  href: string;
  description: string;
}

const USER_NAV_OPTIONS: NavOption[] = [
  {
    label: "Profile",
    shortLabel: "Profile",
    href: "/profile",
    description: "Identity, target role & skill inventory",
  },
  {
    label: "Career Recommendation",
    shortLabel: "Career Recommendation",
    href: "/career",
    description:
      "Recommend suitable career opportunities based on qualifications, skills and interests",
  },
  {
    label: "Skill Gap Identification",
    shortLabel: "Skill Gap",
    href: "/skill-gap",
    description: "Compare current skills vs role targets",
  },
  {
    label: "Learning Pathway",
    shortLabel: "Pathway",
    href: "/learning-pathway",
    description: "Tailored roadmap to close skill gaps",
  },
  {
    label: "Job Recommendation",
    shortLabel: "Jobs",
    href: "/job-recommendation",
    description: "Matched roles aligned to your skills",
  },
];

const ADMIN_NAV_OPTIONS: NavOption[] = [
  {
    label: "Admin Dashboard",
    shortLabel: "Dashboard",
    href: "/admin",
    description: "Overview of system activities and statistics",
  },
  {
    label: "User Management",
    shortLabel: "Users",
    href: "/admin/users",
    description: "Manage registered users and accounts",
  },
  {
    label: "Career Management",
    shortLabel: "Careers",
    href: "/admin/careers",
    description: "Manage career recommendations",
  },
  {
    label: "Skill Management",
    shortLabel: "Skills",
    href: "/admin/skills",
    description: "Manage professional and technical skills",
  },
  {
    label: "Learning Pathway & Resources Management",
    shortLabel: "Resources",
    href: "/admin/learning-resources",
    description: "Manage Pathways, courses and learning materials",
  },
  {
    label: "Job Management",
    shortLabel: "Jobs",
    href: "/admin/jobs",
    description: "Manage job vacancies and companies",
  },
  {
    label: "System Settings",
    shortLabel: "Settings",
    href: "/admin/settings",
    description: "Manage system configurations",
  },
  {
    label: "Audit Log",
    shortLabel: "Audit Log",
    href: "/admin/audit-logs",
    description: "Review system activities and records",
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [account, setAccount] = useState<{
    email: string;
    fullName: string;
    role: "admin" | "user";
  } | null>(null);

  // Select navigation according to user role
  const NAV_OPTIONS =
    account?.role === "admin"
      ? ADMIN_NAV_OPTIONS
      : USER_NAV_OPTIONS;

  // Get active navigation item
  const activeItem =
    NAV_OPTIONS.find((item) =>
      item.href === "/admin"
        ? pathname === "/admin"
        : pathname === item.href ||
          pathname.startsWith(`${item.href}/`)
    ) ?? null;

  // Get authenticated account information
  useEffect(() => {
    fetch("/api/auth/session")
      .then((res) => res.json())
      .then(
        (data: {
          authenticated: boolean;
          user: {
            email: string;
            fullName: string;
            role: "admin" | "user";
          } | null;
        }) => {
          if (data.authenticated && data.user) {
            setAccount({
              email: data.user.email,
              fullName: data.user.fullName,
              role: data.user.role,
            });
          }
        }
      )
      .catch(() => {
        // Ignore transient session fetch errors
      });
  }, []);

  // Sign out
  async function handleSignOut() {
    setSigningOut(true);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  // Close mobile sidebar using Escape key
  useEffect(() => {
    if (!mobileOpen) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <>
      {/* Sticky Mobile / Tablet Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-800 bg-slate-950/95 px-4 py-3 text-white backdrop-blur lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href={account?.role === "admin" ? "/admin" : "/dashboard"}
            className="flex shrink-0 items-center"
          >
            <span className="font-aeonik text-base font-extrabold tracking-[0.2em] sm:text-lg">
              NEXTOR
            </span>
          </Link>

          {activeItem && (
            <>
              <span className="hidden text-slate-600 sm:inline">
                /
              </span>
              <span className="hidden truncate rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-medium text-cyan-300 ring-1 ring-slate-800 sm:inline-block">
                {activeItem.label}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:bg-slate-800"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            {mobileOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
              />
            )}
          </svg>

          <span>{mobileOpen ? "Close" : "Menu"}</span>
        </button>
      </header>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] shrink-0 flex-col border-r border-slate-800 bg-slate-950 text-slate-100 transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:max-w-none lg:translate-x-0 ${
          mobileOpen
            ? "translate-x-0 shadow-2xl"
            : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 px-6 py-5 lg:py-6">
          <div>
            <Link
              href={account?.role === "admin" ? "/admin" : "/dashboard"}
              onClick={() => setMobileOpen(false)}
              className="font-aeonik block text-xl font-extrabold tracking-[0.22em] text-white"
            >
              NEXTOR
            </Link>

            <p className="text-[11px] font-medium text-slate-400">
              Career Navigation Suite
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:bg-slate-900 hover:text-white lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Navigation Section */}
        <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-6">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Workspace Modules
          </p>

          {NAV_OPTIONS.map((item) => {
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={`group relative flex min-h-[56px] items-start rounded-xl px-3.5 py-3 ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-snug">
                    {item.label}
                  </span>

                  <p
                    className={`mt-0.5 text-xs leading-snug ${
                      isActive
                        ? "text-blue-100"
                        : "text-slate-500"
                    }`}
                  >
                    {item.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Footer Status & Account */}
        <div className="space-y-3 border-t border-slate-800/80 px-5 py-4">
          {account && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-white">
                  {account.fullName}
                </p>

                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    account.role === "admin"
                      ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30"
                      : "bg-slate-800 text-slate-300 ring-1 ring-slate-700"
                  }`}
                >
                  {account.role}
                </span>
              </div>

              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                {account.email}
              </p>

              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200 disabled:opacity-60"
              >
                {signingOut ? "Signing out..." : "Sign Out"}
              </button>
            </div>
          )}

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">
                System Status
              </span>

              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Active
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Quick-Switch Bar */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-slate-200 bg-white/95 px-1 py-1.5 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur sm:hidden"
      >
        {NAV_OPTIONS.slice(0, 4).map((item) => {
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
              className={`flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span className="truncate">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
