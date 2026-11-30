import type { DocumentCategory } from "@/lib/types/database";

/**
 * Clean data contracts reserved for Phase 2+ AI intelligence and verification workflows.
 * Not implemented in Phase 1; defined early so subsequent phases share consistent grounding shapes.
 */

export type VerificationStatus = "pending" | "verified" | "edited" | "rejected";

export interface EvidenceCitation {
  documentId: string;
  pageNumber: number;
  sourceQuote: string;
}

export interface DocumentClassificationContract {
  documentId: string;
  predictedCategory: DocumentCategory;
  confidence: number;
  summary: string;
  verificationStatus: VerificationStatus;
}

export interface ExtractedFactContract {
  id: string;
  firmId: string;
  caseId: string;
  factType: "material_fact" | "claim" | "admission" | "amount" | "date" | "direction";
  statement: string;
  eventDate: string | null;
  citation: EvidenceCitation;
  verificationStatus: VerificationStatus;
  verifiedBy: string | null;
  verifiedAt: string | null;
}

export interface TimelineEventContract {
  id: string;
  firmId: string;
  caseId: string;
  eventDate: string;
  datePrecision: "exact" | "month" | "year" | "approximate";
  title: string;
  description: string;
  citation: EvidenceCitation;
  verificationStatus: VerificationStatus;
}

export interface ContradictionFindingContract {
  id: string;
  firmId: string;
  caseId: string;
  severity: "high" | "medium" | "low";
  topic: string;
  explanation: string;
  primaryCitation: EvidenceCitation;
  conflictingCitation: EvidenceCitation;
  verificationStatus: VerificationStatus;
}

export interface CourtOrderTaskContract {
  id: string;
  firmId: string;
  caseId: string;
  actionTitle: string;
  responsibleParty: string;
  dueDate: string | null;
  status: "todo" | "in_progress" | "completed";
  citation: EvidenceCitation;
  verificationStatus: VerificationStatus;
}

export interface HearingPreparationReportContract {
  id: string;
  firmId: string;
  caseId: string;
  hearingDate: string | null;
  executiveSummary: string;
  verifiedFactCount: number;
  openContradictionCount: number;
  pendingTaskCount: number;
  generatedAt: string;
}
