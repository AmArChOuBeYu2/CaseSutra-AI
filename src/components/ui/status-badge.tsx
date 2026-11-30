import { cn } from "@/lib/utils";
import {
  EXTRACTION_STATUS_META,
  FIRM_ROLE_LABELS,
  getCaseStageLabel,
  getCaseStatusLabel,
} from "@/lib/constants/legal";
import type {
  CaseStage,
  CaseStatus,
  ExtractionStatus,
  FirmRole,
} from "@/lib/types/database";

const CASE_STATUS_STYLES: Record<CaseStatus, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  pending_filing: "bg-sky-50 text-sky-700 ring-sky-600/20",
  stayed: "bg-amber-50 text-amber-800 ring-amber-600/20",
  disposed: "bg-slate-100 text-slate-700 ring-slate-500/20",
  archived: "bg-zinc-100 text-zinc-600 ring-zinc-500/20",
};

const EXTRACTION_TONE_STYLES = {
  success: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  warning: "bg-amber-50 text-amber-800 ring-amber-600/25",
  danger: "bg-rose-50 text-rose-700 ring-rose-600/20",
  neutral: "bg-slate-100 text-slate-700 ring-slate-500/20",
};

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        CASE_STATUS_STYLES[status],
      )}
    >
      {getCaseStatusLabel(status)}
    </span>
  );
}

export function CaseStageBadge({ stage }: { stage: CaseStage }) {
  return (
    <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/15">
      {getCaseStageLabel(stage)}
    </span>
  );
}

export function ExtractionStatusBadge({ status }: { status: ExtractionStatus }) {
  const meta = EXTRACTION_STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        EXTRACTION_TONE_STYLES[meta.tone],
      )}
    >
      {meta.label}
    </span>
  );
}

export function FirmRoleBadge({ role }: { role: FirmRole }) {
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-500/15">
      {FIRM_ROLE_LABELS[role]}
    </span>
  );
}
