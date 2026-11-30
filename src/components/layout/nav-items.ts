export type NavIconKey =
  | "dashboard"
  | "cases"
  | "documents"
  | "timeline"
  | "contradictions"
  | "action-center"
  | "hearings"
  | "reports"
  | "settings";

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: NavIconKey;
  badge?: string;
}

export const SIDEBAR_NAV_ITEMS: SidebarNavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  { label: "Cases", href: "/cases", icon: "cases" },
  { label: "Documents", href: "/documents", icon: "documents" },
  { label: "Timeline", href: "/timeline", icon: "timeline", badge: "Phase 2" },
  {
    label: "Contradictions",
    href: "/contradictions",
    icon: "contradictions",
    badge: "Phase 2",
  },
  {
    label: "Action Center",
    href: "/action-center",
    icon: "action-center",
    badge: "Phase 2",
  },
  { label: "Hearings", href: "/hearings", icon: "hearings" },
  { label: "Reports", href: "/reports", icon: "reports", badge: "Phase 3" },
  { label: "Settings", href: "/settings", icon: "settings" },
];
