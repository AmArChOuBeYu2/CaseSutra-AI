import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth";
import { getFirmMembers } from "@/lib/queries/dashboard";
import { SettingsForm } from "@/components/settings/settings-form";
import { PageSkeleton } from "@/components/ui/state-cards";

async function SettingsContent() {
  const { profile, firm } = await getAuthContext();
  const firmMembers = await getFirmMembers(firm.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Chambers Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your advocate profile, firm identity, and workspace directory.
        </p>
      </div>

      <SettingsForm
        profile={profile}
        firm={firm}
        firmMembers={firmMembers}
      />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={4} />}>
      <SettingsContent />
    </Suspense>
  );
}
