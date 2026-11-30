"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Briefcase,
  CalendarClock,
  CheckSquare,
  Clock,
  FileBarChart,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Scale,
  Settings,
  X,
} from "lucide-react";
import { FIRM_ROLE_LABELS } from "@/lib/constants/legal";
import type { FirmRole } from "@/lib/types/database";
import { cn } from "@/lib/utils";
import { SIDEBAR_NAV_ITEMS, type NavIconKey } from "@/components/layout/nav-items";

function NavIcon({ icon, className }: { icon: NavIconKey; className?: string }) {
  switch (icon) {
    case "dashboard":
      return <LayoutDashboard className={className} />;
    case "cases":
      return <Briefcase className={className} />;
    case "documents":
      return <FileText className={className} />;
    case "timeline":
      return <Clock className={className} />;
    case "contradictions":
      return <AlertTriangle className={className} />;
    case "action-center":
      return <CheckSquare className={className} />;
    case "hearings":
      return <CalendarClock className={className} />;
    case "reports":
      return <FileBarChart className={className} />;
    case "settings":
      return <Settings className={className} />;
  }
}

export function AppShell({
  firmName,
  userName,
  userEmail,
  userRole,
  children,
}: {
  firmName: string;
  userName: string;
  userEmail: string;
  userRole: FirmRole;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary Navigation">
      {SIDEBAR_NAV_ITEMS.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition",
              isActive
                ? "bg-white/10 text-white shadow-xs"
                : "text-slate-300 hover:bg-white/5 hover:text-white",
            )}
          >
            <span className="flex items-center gap-3">
              <NavIcon
                icon={item.icon}
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive
                    ? "text-amber-400"
                    : "text-slate-400 group-hover:text-slate-200",
                )}
              />
              <span>{item.label}</span>
            </span>
            {item.badge ? (
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 ring-1 ring-inset ring-slate-700">
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const sidebarFooter = (
    <div className="border-t border-slate-800 p-4">
      <div className="rounded-lg bg-slate-800/70 p-3">
        <p className="truncate text-sm font-medium text-white">{userName}</p>
        <p className="truncate text-xs text-slate-400">{userEmail}</p>
        <div className="mt-2 flex items-center justify-between">
          <span className="inline-flex rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
            {FIRM_ROLE_LABELS[userRole]}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-950 text-white border-r border-slate-800">
        <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400 ring-1 ring-amber-400/30">
            <Scale className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-white">
              CaseSutra AI
            </p>
            <p className="truncate text-xs text-slate-400">{firmName}</p>
          </div>
        </div>
        {renderNavLinks()}
        {sidebarFooter}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-slate-950 text-white">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                  <Scale className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    CaseSutra AI
                  </p>
                  <p className="truncate text-xs text-slate-400">{firmName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
            {sidebarFooter}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {firmName}
              </p>
              <p className="hidden text-xs text-slate-500 sm:block">
                Firm-Isolated Litigation Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/cases?new=1"
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 sm:px-3.5 sm:py-2 sm:text-sm"
            >
              + New Case
            </Link>
            <Link
              href="/documents?upload=1"
              className="hidden rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              Upload PDF
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
