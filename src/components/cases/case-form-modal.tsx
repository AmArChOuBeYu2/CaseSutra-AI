"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import {
  CASE_MEMBER_ROLE_OPTIONS,
  CASE_STAGE_OPTIONS,
  CASE_STATUS_OPTIONS,
  CASE_TYPE_OPTIONS,
} from "@/lib/constants/legal";
import type {
  CaseMemberRole,
  CaseRow,
  CaseStage,
  CaseStatus,
  CaseType,
  ProfileRow,
} from "@/lib/types/database";
import { createCaseSchema } from "@/lib/validations/cases";
import { ErrorBanner } from "@/components/ui/state-cards";

export interface ExistingMemberAssignment {
  user_id: string;
  case_role: CaseMemberRole;
}

export function CaseFormModal({
  open,
  onClose,
  firmMembers,
  initialCase,
  initialMembers = [],
  currentUserId,
}: {
  open: boolean;
  onClose: () => void;
  firmMembers: Pick<ProfileRow, "id" | "full_name" | "email" | "role">[];
  initialCase?: CaseRow;
  initialMembers?: ExistingMemberAssignment[];
  currentUserId: string;
}) {
  const router = useRouter();
  const isEditing = Boolean(initialCase);

  const [title, setTitle] = useState(initialCase?.title ?? "");
  const [caseNumber, setCaseNumber] = useState(initialCase?.case_number ?? "");
  const [cnrNumber, setCnrNumber] = useState(initialCase?.cnr_number ?? "");
  const [courtName, setCourtName] = useState(initialCase?.court_name ?? "");
  const [caseType, setCaseType] = useState<CaseType>(
    initialCase?.case_type ?? "civil",
  );
  const [petitioner, setPetitioner] = useState(initialCase?.petitioner ?? "");
  const [respondent, setRespondent] = useState(initialCase?.respondent ?? "");
  const [status, setStatus] = useState<CaseStatus>(
    initialCase?.status ?? "active",
  );
  const [stage, setStage] = useState<CaseStage>(
    initialCase?.stage ?? "pleadings",
  );
  const [nextHearingDate, setNextHearingDate] = useState(
    initialCase?.next_hearing_date ?? "",
  );
  const [notes, setNotes] = useState(initialCase?.notes ?? "");

  const [memberMap, setMemberMap] = useState<Record<string, CaseMemberRole>>(
    () => {
      if (initialMembers.length > 0) {
        return Object.fromEntries(
          initialMembers.map((m) => [m.user_id, m.case_role]),
        );
      }
      if (!isEditing) {
        return { [currentUserId]: "lead_counsel" };
      }
      return {};
    },
  );

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  function toggleMember(userId: string) {
    setMemberMap((prev) => {
      const next = { ...prev };
      if (next[userId]) {
        delete next[userId];
      } else {
        next[userId] = "counsel";
      }
      return next;
    });
  }

  function updateMemberRole(userId: string, role: CaseMemberRole) {
    setMemberMap((prev) => ({
      ...prev,
      [userId]: role,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const members = Object.entries(memberMap).map(([userId, caseRole]) => ({
      userId,
      caseRole,
    }));

    const payload = {
      title,
      caseNumber,
      cnrNumber: cnrNumber || null,
      courtName,
      caseType,
      petitioner,
      respondent,
      status,
      stage,
      nextHearingDate: nextHearingDate || "",
      notes: notes || null,
      members,
    };

    const parsed = createCaseSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please verify case fields.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isEditing
        ? `/api/cases/${initialCase!.id}`
        : "/api/cases";
      const method = isEditing ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const result = (await response.json()) as {
        error?: string;
        case?: CaseRow;
      };

      if (!response.ok) {
        setError(result.error ?? "Unable to save case.");
        return;
      }

      onClose();
      if (!isEditing && result.case) {
        router.push(`/cases/${result.case.id}`);
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error saving case.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2
              id="case-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              {isEditing ? "Edit Matter Details" : "Create New Litigation Case"}
            </h2>
            <p className="text-xs text-slate-500">
              All records are stored securely inside your firm’s workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error ? <ErrorBanner title="Cannot save case" message={error} /> : null}

          <div>
            <label
              htmlFor="case-title"
              className="block text-sm font-medium text-slate-700"
            >
              Case Title *
            </label>
            <input
              id="case-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Apex Infrastructure Pvt. Ltd. vs. Union of India"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="case-number"
                className="block text-sm font-medium text-slate-700"
              >
                Case Number *
              </label>
              <input
                id="case-number"
                type="text"
                required
                value={caseNumber}
                onChange={(e) => setCaseNumber(e.target.value)}
                placeholder="W.P.(C) 4821/2026"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="cnr-number"
                className="block text-sm font-medium text-slate-700"
              >
                CNR Number{" "}
                <span className="text-xs font-normal text-slate-400">
                  (Optional)
                </span>
              </label>
              <input
                id="cnr-number"
                type="text"
                value={cnrNumber}
                onChange={(e) => setCnrNumber(e.target.value)}
                placeholder="DLHC010123452026"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="court-name"
                className="block text-sm font-medium text-slate-700"
              >
                Court / Forum *
              </label>
              <input
                id="court-name"
                type="text"
                required
                value={courtName}
                onChange={(e) => setCourtName(e.target.value)}
                placeholder="High Court of Delhi"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="case-type"
                className="block text-sm font-medium text-slate-700"
              >
                Case Type *
              </label>
              <select
                id="case-type"
                value={caseType}
                onChange={(e) => setCaseType(e.target.value as CaseType)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              >
                {CASE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="petitioner"
                className="block text-sm font-medium text-slate-700"
              >
                Petitioner / Plaintiff / Appellant *
              </label>
              <input
                id="petitioner"
                type="text"
                required
                value={petitioner}
                onChange={(e) => setPetitioner(e.target.value)}
                placeholder="Apex Infrastructure Pvt. Ltd."
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="respondent"
                className="block text-sm font-medium text-slate-700"
              >
                Respondent / Defendant *
              </label>
              <input
                id="respondent"
                type="text"
                required
                value={respondent}
                onChange={(e) => setRespondent(e.target.value)}
                placeholder="Union of India & Ors."
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="case-status"
                className="block text-sm font-medium text-slate-700"
              >
                Status
              </label>
              <select
                id="case-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as CaseStatus)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              >
                {CASE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="case-stage"
                className="block text-sm font-medium text-slate-700"
              >
                Litigation Stage
              </label>
              <select
                id="case-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as CaseStage)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              >
                {CASE_STAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="next-hearing"
                className="block text-sm font-medium text-slate-700"
              >
                Next Hearing Date
              </label>
              <input
                id="next-hearing"
                type="date"
                value={nextHearingDate}
                onChange={(e) => setNextHearingDate(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>
          </div>

          {/* Assigned Members */}
          <div>
            <p className="text-sm font-medium text-slate-700">
              Assigned Chambers Team
            </p>
            <div className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200">
              {firmMembers.map((member) => {
                const assignedRole = memberMap[member.id];
                const isSelected = Boolean(assignedRole);
                return (
                  <div
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <label className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleMember(member.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                      />
                      <span>
                        <span className="font-medium">{member.full_name}</span>
                        <span className="ml-2 text-xs text-slate-500">
                          {member.email}
                        </span>
                      </span>
                    </label>

                    {isSelected ? (
                      <select
                        value={assignedRole}
                        onChange={(e) =>
                          updateMemberRole(
                            member.id,
                            e.target.value as CaseMemberRole,
                          )
                        }
                        aria-label={`Role for ${member.full_name}`}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800"
                      >
                        {CASE_MEMBER_ROLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="case-notes"
              className="block text-sm font-medium text-slate-700"
            >
              Brief Matter Notes{" "}
              <span className="text-xs font-normal text-slate-400">
                (Optional)
              </span>
            </label>
            <textarea
              id="case-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Key relief sought, interim stay status, or filing remarks..."
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Create Case"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
