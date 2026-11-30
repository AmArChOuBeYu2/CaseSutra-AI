import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth";
import { getFirmSummaryCounts } from "@/lib/queries/dashboard";
import {
  PageSkeleton,
  PhaseModulePlaceholder,
} from "@/components/ui/state-cards";

async function ActionCenterContent() {
  const { firm } = await getAuthContext();
  const counts = await getFirmSummaryCounts(firm.id);

  return (
    <PhaseModulePlaceholder
      title="Court Order Action Center"
      phaseLabel="Scheduled for Phase 2 — Intelligence Layer"
      description="Extracts judicial directions, filing deadlines, cost orders, and compliance tasks directly from Court Orders with assignee tracking."
      metrics={[
        { label: "Active Cases", value: counts.activeCases, href: "/cases" },
        {
          label: "Upcoming Hearings",
          value: counts.upcomingHearings,
          href: "/hearings",
        },
        {
          label: "Indexed Documents",
          value: counts.totalDocuments,
          href: "/documents",
        },
      ]}
      prerequisites={[
        "Upload Court Orders as PDFs inside the relevant Case workspace.",
        "Upcoming CourtOrderTaskContract links every extracted compliance task to exact order page and quote.",
        "Supports human verification and status tracking before hearing dates.",
      ]}
    />
  );
}

export default function ActionCenterPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <ActionCenterContent />
    </Suspense>
  );
}
