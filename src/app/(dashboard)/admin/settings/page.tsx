
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { systemSettingsSchema } from "@/lib/validation/workspace";

interface SystemSettings {
  appName: string;
  description: string;
  contactEmail: string;
  language: string;
  registrationEnabled: boolean;
  emailVerification: boolean;
  adminApproval: boolean;
  defaultRole: string;
  sessionTimeout: string;
  maxLoginAttempts: number;
  accountLockout: boolean;
  strongPassword: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
}

const initialSettings: SystemSettings = {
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
  maxLoginAttempts: 5,
  accountLockout: true,
  strongPassword: true,
  maintenanceMode: false,
  maintenanceMessage:
    "NEXTOR is currently under maintenance. Please try again later.",
};

// Enabled / Disabled Dropdown Component
function SettingDropdown({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center">
      <div>
        <p className="text-sm font-medium text-slate-800">
          {label}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {description}
        </p>
      </div>

      <select
        value={checked ? "enabled" : "disabled"}
        onChange={(e) =>
          onChange(e.target.value === "enabled")
        }
        aria-label={label}
        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-40"
      >
        <option value="enabled">Enabled</option>
        <option value="disabled">Disabled</option>
      </select>
    </div>
  );
}

// Reusable Settings Section
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="w-full rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-5 border-b border-slate-100 pb-4">
        <h2 className="text-base font-semibold text-slate-900">
          {title}
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          {description}
        </p>
      </div>

      {children}
    </section>
  );
}

export default function SystemSettingsPage() {
  const [settings, setSettings] =
    useState<SystemSettings>(initialSettings);

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as { settings?: SystemSettings };
      })
      .then((data) => {
        if (data?.settings) {
          setSettings(data.settings);
        }
      })
      .catch(() => {
        // Keep initial defaults if fetch fails
      });
  }, []);

  function updateSetting<K extends keyof SystemSettings>(
    key: K,
    value: SystemSettings[K]
  ) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setSaved(false);
    setErrorMessage(null);
  }

  async function handleSave() {
    setErrorMessage(null);
    setSaved(false);

    const validated = systemSettingsSchema.safeParse(settings);
    if (!validated.success) {
      const firstError = Object.values(
        validated.error.flatten().fieldErrors
      ).flat()[0];
      setErrorMessage(firstError ?? "Please check your settings inputs.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.data),
      });

      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? "Failed to save system settings.");
      }

      const payload = (await res.json()) as { settings?: SystemSettings };
      if (payload.settings) {
        setSettings(payload.settings);
      }
      setSaved(true);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to save settings."
      );
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setSettings(initialSettings);
    setSaved(false);
    setErrorMessage(null);
  }

  return (
    <div className="w-full max-w-none space-y-8 pb-16 min-h-screen px-2 sm:px-4 lg:px-6">

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            System Settings
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage general application configurations, security and platform settings.
          </p>
        </div>
      </div>

      {/* 1. General Settings */}
      <Section
        title="General Settings"
        description="Manage the basic information of your NEXTOR application."
      >
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Application Name
            </label>

            <input
              value={settings.appName}
              onChange={(e) =>
                updateSetting("appName", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Contact Email
            </label>

            <input
              type="email"
              value={settings.contactEmail}
              onChange={(e) =>
                updateSetting("contactEmail", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Application Description
            </label>

            <textarea
              rows={3}
              value={settings.description}
              onChange={(e) =>
                updateSetting("description", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Default Language
            </label>

            <select
              value={settings.language}
              onChange={(e) =>
                updateSetting("language", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="English">English</option>
            </select>
          </div>

        </div>
      </Section>

      {/* 2. User Registration Settings */}
      <Section
        title="User Registration Settings"
        description="Control how users register and access NEXTOR."
      >
        <div className="divide-y divide-slate-100">

          <SettingDropdown
            label="Enable User Registration"
            description="Allow new users to create NEXTOR accounts."
            checked={settings.registrationEnabled}
            onChange={(v) =>
              updateSetting("registrationEnabled", v)
            }
          />

          <SettingDropdown
            label="Email Verification"
            description="Require users to verify their email address."
            checked={settings.emailVerification}
            onChange={(v) =>
              updateSetting("emailVerification", v)
            }
          />

          <SettingDropdown
            label="Administrator Approval"
            description="Require administrator approval before new accounts can access the platform."
            checked={settings.adminApproval}
            onChange={(v) =>
              updateSetting("adminApproval", v)
            }
          />

        </div>

        <div className="mt-6 max-w-sm">
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Default Account Role
          </label>

          <select
            value={settings.defaultRole}
            onChange={(e) =>
              updateSetting("defaultRole", e.target.value)
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="user">User</option>
          </select>

          <p className="mt-1 text-xs text-slate-500">
            New public registrations should receive the User role.
          </p>
        </div>
      </Section>

      {/* 3. Security Settings */}
      <Section
        title="Security Settings"
        description="Configure application session and login security preferences."
      >
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Session Timeout
            </label>

            <select
              value={settings.sessionTimeout}
              onChange={(e) =>
                updateSetting("sessionTimeout", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="60">60 minutes</option>
              <option value="120">120 minutes</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Maximum Login Attempts
            </label>

            <select
              value={settings.maxLoginAttempts}
              onChange={(e) =>
                updateSetting(
                  "maxLoginAttempts",
                  Number(e.target.value)
                )
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value={10}>10 Attempts</option>
              <option value={20}>20 Attempts</option>
              <option value={30}>30 Attempts</option>
            </select>
          </div>

        </div>

        <div className="mt-5 divide-y divide-slate-100">

          <SettingDropdown
            label="Account Lockout"
            description="Enable account lockout after repeated failed login attempts."
            checked={settings.accountLockout}
            onChange={(v) =>
              updateSetting("accountLockout", v)
            }
          />

          <SettingDropdown
            label="Strong Password Policy"
            description="Require strong passwords for user accounts."
            checked={settings.strongPassword}
            onChange={(v) =>
              updateSetting("strongPassword", v)
            }
          />

        </div>
      </Section>

      {/* 4. Platform Settings */}
      <Section
        title="Platform Settings"
        description="Manage the availability and maintenance status of NEXTOR."
      >
        <SettingDropdown
          label="Maintenance Mode"
          description="Enable maintenance mode to temporarily restrict normal platform access."
          checked={settings.maintenanceMode}
          onChange={(v) =>
            updateSetting("maintenanceMode", v)
          }
        />

        <div className="mt-5">
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Maintenance Message
          </label>

          <textarea
            rows={3}
            value={settings.maintenanceMessage}
            onChange={(e) =>
              updateSetting("maintenanceMessage", e.target.value)
            }
            disabled={!settings.maintenanceMode}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
          />
        </div>
      </Section>

      {/* 5. System Information */}
      <Section
        title="System Information"
        description="Basic information about the NEXTOR application and its services."
      >
        <div className="divide-y divide-slate-100">

          <div className="flex items-center justify-between gap-4 py-4">
            <span className="text-sm text-slate-600">
              Application Name
            </span>

            <span className="text-sm font-medium text-slate-900">
              NEXTOR
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <span className="text-sm text-slate-600">
              Application Version
            </span>

            <span className="text-sm font-medium text-slate-900">
              1.0.0
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <span className="text-sm text-slate-600">
              Environment
            </span>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              {process.env.NODE_ENV === "production"
                ? "Production"
                : "Development"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <span className="text-sm text-slate-600">
              Database
            </span>

            <span className="text-sm font-medium text-slate-700">
              Supabase PostgreSQL
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <span className="text-sm text-slate-600">
              Authentication
            </span>

            <span className="text-sm font-medium text-slate-700">
              Supabase Auth
            </span>
          </div>

        </div>
      </Section>

      {/* 6. Database Backup */}
      <Section
        title="Database Backup"
        description="Download a backup copy of system records and user data."
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-slate-800">
              Export System Snapshot
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Generates an administrator-only backup file of profiles, skills, pathways, and job records.
            </p>
          </div>

          <a
            href="/api/admin/backup"
            download
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Download Backup
          </a>
        </div>
      </Section>

      {/* Save and Reset */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">

        <div>
          {errorMessage ? (
            <p role="alert" className="text-sm font-medium text-rose-600">
              {errorMessage}
            </p>
          ) : saved ? (
            <p className="text-sm font-medium text-emerald-700">
              System settings saved successfully.
            </p>
          ) : (
            <p className="text-sm text-slate-500">
              Review your configurations before saving.
            </p>
          )}
        </div>

        <div className="flex gap-3">

          <button
            type="button"
            disabled={saving}
            onClick={handleReset}
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Reset
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>

        </div>
      </div>

    </div>
  );
}
