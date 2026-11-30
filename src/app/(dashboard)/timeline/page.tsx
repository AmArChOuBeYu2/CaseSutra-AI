import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth";
import { getFirmSummaryCounts } from "@/lib/queries/dashboard";
import {
  PageSkeleton,
  PhaseModulePlaceholder,
} from "@/components/ui/state-cards";

async function TimelineContent() {
  const { firm } = await getAuthContext();
  const counts = await getFirmSummaryCounts(firm.id);

  return (
    <PhaseModulePlaceholder
      title="Evidence-Linked Case Timeline"
      phaseLabel="Scheduled for Phase 2 — Intelligence Layer"
      description="Chronological reconstruction of events, notices, filings, and orders extracted from uploaded pleadings with page-level quotes and human verification."
      metrics={[
        { label: "Active Cases", value: counts.activeCases, href: "/cases" },
        {
          label: "Indexed Documents",
          value: counts.totalDocuments,
          href: "/documents",
        },
        {
          label: "PDFs Requiring OCR",
          value: counts.ocrPendingDocuments,
          href: "/documents",
        },
      ]}
      prerequisites={[
        "Upload digital or scanned pleadings into a matter under Cases or Documents.",
        "Page-wise text stored in document_pages provides exact page numbers for timeline citations.",
        "Upcoming Phase 2 TimelineEventContract enforces human verification status (pending/verified/edited/rejected).",
      ]}
    />
  );
}

export default function TimelinePage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <TimelineContent />
    </Suspense>
  );
}
