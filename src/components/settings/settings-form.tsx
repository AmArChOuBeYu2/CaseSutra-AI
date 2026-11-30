"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Users } from "lucide-react";
import type { FirmRow, ProfileRow } from "@/lib/types/database";
import { updateProfileSettingsSchema } from "@/lib/validations/auth";
import { ErrorBanner } from "@/components/ui/state-cards";
import { FirmRoleBadge } from "@/components/ui/status-badge";

export function SettingsForm({
  profile,
  firm,
  firmMembers,
}: {
  profile: ProfileRow;
  firm: FirmRow;
  firmMembers: Pick<
    ProfileRow,
    "id" | "full_name" | "email" | "role" | "bar_council_id"
  >[];
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name);
  const [barCouncilId, setBarCouncilId] = useState(
    profile.bar_council_id ?? "",
  );
  const [firmName, setFirmName] = useState(firm.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const canRenameFirm = profile.role === "partner" || profile.role === "admin";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);

    const parsed = updateProfileSettingsSchema.safeParse({
      fullName,
      barCouncilId: barCouncilId || null,
      firmName: canRenameFirm ? firmName : undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid settings values.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/settings/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Unable to save settings.");
        return;
      }

      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save profile settings.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
        >
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Advocate &amp; Chambers Profile
            </h2>
            <p className="text-xs text-slate-500">
              Manage your chambers identity and firm settings.
            </p>
          </div>

          {error ? <ErrorBanner title="Save failed" message={error} /> : null}

          {saved ? (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Settings updated successfully.</span>
            </div>
          ) : null}

          <div>
            <label
              htmlFor="settings-email"
              className="block text-sm font-medium text-slate-700"
            >
              Work Email
            </label>
            <input
              id="settings-email"
              type="email"
              disabled
              value={profile.email}
              className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-500"
            />
          </div>

          <div>
            <label
              htmlFor="settings-full-name"
              className="block text-sm font-medium text-slate-700"
            >
              Full Name *
            </label>
            <input
              id="settings-full-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="settings-bar-id"
              className="block text-sm font-medium text-slate-700"
            >
              Bar Council Enrolment No.
            </label>
            <input
              id="settings-bar-id"
              type="text"
              value={barCouncilId}
              onChange={(e) => setBarCouncilId(e.target.value)}
              placeholder="e.g., D/1234/2018"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="settings-firm-name"
              className="block text-sm font-medium text-slate-700"
            >
              Law Firm / Chambers Name
            </label>
            <input
              id="settings-firm-name"
              type="text"
              disabled={!canRenameFirm}
              value={firmName}
              onChange={(e) => setFirmName(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
            {!canRenameFirm ? (
              <p className="mt-1 text-xs text-slate-500">
                Only Partners or Firm Admins can rename the firm workspace.
              </p>
            ) : null}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>

      <div className="lg:col-span-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-slate-600" />
            <h2 className="text-lg font-semibold text-slate-900">
              Firm Directory ({firmMembers.length})
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Members scoped to {firm.name} under Row Level Security.
          </p>

          <ul className="mt-4 divide-y divide-slate-100">
            {firmMembers.map((member) => (
              <li
                key={member.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {member.full_name}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {member.email}
                  </p>
                  {member.bar_council_id ? (
                    <p className="font-mono text-[11px] text-slate-400">
                      Bar ID: {member.bar_council_id}
                    </p>
                  ) : null}
                </div>
                <FirmRoleBadge role={member.role} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
