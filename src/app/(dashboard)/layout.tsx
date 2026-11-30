import { Suspense, type ReactNode } from "react";
import { getAuthContext } from "@/lib/auth";
import { AppShell } from "@/components/layout/app-shell";

async function AuthenticatedLayoutContent({
  children,
}: {
  children: ReactNode;
}) {
  const { profile, firm } = await getAuthContext();

  return (
    <AppShell
      firmName={firm.name}
      userName={profile.full_name}
      userEmail={profile.email}
      userRole={profile.role}
    >
      {children}
    </AppShell>
  );
}

function DashboardShellSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <div className="hidden lg:block lg:w-64 bg-slate-950" />
      <div className="flex-1 p-6 space-y-6 animate-pulse">
        <div className="h-10 w-64 rounded-lg bg-slate-200" />
        <div className="h-64 rounded-xl bg-white border border-slate-200" />
      </div>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardShellSkeleton />}>
      <AuthenticatedLayoutContent>{children}</AuthenticatedLayoutContent>
    </Suspense>
  );
}
