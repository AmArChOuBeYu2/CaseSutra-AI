import type {
  CaseMemberRole,
  CaseStage,
  CaseStatus,
  CaseType,
  DocumentCategory,
  ExtractionStatus,
  FirmRole,
} from "@/lib/types/database";

export const CASE_TYPE_OPTIONS: { value: CaseType; label: string }[] = [
  { value: "civil", label: "Civil Suit" },
  { value: "commercial", label: "Commercial Suit" },
  { value: "writ", label: "Writ Petition (Art. 226 / 32)" },
  { value: "criminal", label: "Criminal" },
  { value: "arbitration", label: "Arbitration (Sec. 9 / 11 / 34)" },
  { value: "insolvency", label: "Insolvency & Bankruptcy (IBC)" },
  { value: "family", label: "Family & Matrimonial" },
  { value: "tax", label: "Tax & Regulatory" },
  { value: "labour", label: "Labour & Employment" },
  { value: "other", label: "Other Litigation" },
];

export const CASE_STATUS_OPTIONS: { value: CaseStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "pending_filing", label: "Pending Filing" },
  { value: "stayed", label: "Stayed" },
  { value: "disposed", label: "Disposed" },
  { value: "archived", label: "Archived" },
];

export const CASE_STAGE_OPTIONS: { value: CaseStage; label: string }[] = [
  { value: "filing", label: "Filing & Scrutiny" },
  { value: "notice", label: "Notice / Summons" },
  { value: "pleadings", label: "Completion of Pleadings" },
  { value: "issues_framing", label: "Framing of Issues / Charges" },
  { value: "evidence", label: "Evidence / Cross-Examination" },
  { value: "arguments", label: "Final Arguments" },
  { value: "reserved_for_orders", label: "Reserved for Orders" },
  { value: "compliance", label: "Order Compliance / Execution" },
  { value: "appeal", label: "Appeal / Revision" },
  { value: "closed", label: "Closed" },
];

export const CASE_MEMBER_ROLE_OPTIONS: { value: CaseMemberRole; label: string }[] = [
  { value: "lead_counsel", label: "Lead Counsel" },
  { value: "counsel", label: "Counsel" },
  { value: "paralegal", label: "Paralegal" },
  { value: "observer", label: "Observer" },
];

export const FIRM_ROLE_LABELS: Record<FirmRole, string> = {
  partner: "Partner",
  associate: "Associate",
  paralegal: "Paralegal",
  admin: "Firm Admin",
};

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  unclassified: "Unclassified",
  petition_plaint: "Petition / Plaint",
  written_statement: "Written Statement",
  counter_affidavit: "Counter-Affidavit",
  rejoinder: "Rejoinder",
  court_order: "Court Order",
  annexure_exhibit: "Annexure / Exhibit",
  legal_notice: "Legal Notice",
  vakalatnama: "Vakalatnama",
  misc: "Miscellaneous",
};

export const EXTRACTION_STATUS_META: Record<
  ExtractionStatus,
  { label: string; tone: "success" | "warning" | "danger" | "neutral" }
> = {
  extracted: { label: "Text Extracted", tone: "success" },
  partial_ocr_required: { label: "Partial OCR Required", tone: "warning" },
  requires_ocr: { label: "Requires OCR (Scanned PDF)", tone: "warning" },
  pending: { label: "Pending", tone: "neutral" },
  failed: { label: "Extraction Failed", tone: "danger" },
};

export function getCaseTypeLabel(value: CaseType): string {
  return CASE_TYPE_OPTIONS.find((item) => item.value === value)?.label ?? value;
}

export function getCaseStatusLabel(value: CaseStatus): string {
  return CASE_STATUS_OPTIONS.find((item) => item.value === value)?.label ?? value;
}

export function getCaseStageLabel(value: CaseStage): string {
  return CASE_STAGE_OPTIONS.find((item) => item.value === value)?.label ?? value;
}

export function getCaseMemberRoleLabel(value: CaseMemberRole): string {
  return CASE_MEMBER_ROLE_OPTIONS.find((item) => item.value === value)?.label ?? value;
}
