import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth";
import { getFirmSummaryCounts } from "@/lib/queries/dashboard";
import {
  PageSkeleton,
  PhaseModulePlaceholder,
} from "@/components/ui/state-cards";

async function ContradictionsContent() {
  const { firm } = await getAuthContext();
  const counts = await getFirmSummaryCounts(firm.id);

  return (
    <PhaseModulePlaceholder
      title="Cross-Document Contradiction Detection"
      phaseLabel="Scheduled for Phase 2 — Intelligence Layer"
      description="Pairwise verification of factual assertions, dates, and monetary figures across Plaints, Written Statements, Affidavits, and Annexures."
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
        "At least two extracted documents per case enable cross-pleading consistency checks.",
        "ContradictionFindingContract pairs primaryCitation and conflictingCitation with verbatim source quotes.",
        "Every flagged contradiction awaits advocate verification before entering hearing briefs.",
      ]}
    />
  );
}

export default function ContradictionsPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <ContradictionsContent />
    </Suspense>
  );
}
