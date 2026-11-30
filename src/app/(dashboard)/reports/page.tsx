import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth";
import { getFirmSummaryCounts } from "@/lib/queries/dashboard";
import {
  PageSkeleton,
  PhaseModulePlaceholder,
} from "@/components/ui/state-cards";

async function ReportsContent() {
  const { firm } = await getAuthContext();
  const counts = await getFirmSummaryCounts(firm.id);

  return (
    <PhaseModulePlaceholder
      title="Hearing Preparation Reports"
      phaseLabel="Scheduled for Phase 3 — Synthesis & Verification"
      description="Generates structured hearing briefs combining verified chronology, open contradictions, pending court directions, and counsel talking points."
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
        "Maintain accurate case stages, party details, and next hearing dates under Cases.",
        "Reports will surface verification counts explicitly so Senior Counsel see verified vs. pending AI items.",
        "HearingPreparationReportContract is defined in src/lib/types/future-phases.ts.",
      ]}
    />
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <ReportsContent />
    </Suspense>
  );
}
