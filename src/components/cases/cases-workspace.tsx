"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  Briefcase,
  FileText,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import {
  CASE_STATUS_OPTIONS,
  getCaseTypeLabel,
} from "@/lib/constants/legal";
import type { CaseRow, CaseStatus, ProfileRow } from "@/lib/types/database";
import { cn, formatIndianDate } from "@/lib/utils";
import {
  CaseFormModal,
  type ExistingMemberAssignment,
} from "@/components/cases/case-form-modal";
import { EmptyState, ErrorBanner } from "@/components/ui/state-cards";
import { CaseStageBadge, CaseStatusBadge } from "@/components/ui/status-badge";

export function CasesWorkspace({
  cases,
  firmMembers,
  documentCountByCase,
  membersByCase,
  currentUserId,
  initialOpenNew = false,
}: {
  cases: CaseRow[];
  firmMembers: Pick<ProfileRow, "id" | "full_name" | "email" | "role">[];
  documentCountByCase: Record<string, number>;
  membersByCase: Record<string, ExistingMemberAssignment[]>;
  currentUserId: string;
  initialOpenNew?: boolean;
}) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all_non_archived" | CaseStatus | "all">(
    "all_non_archived",
  );
  const [createOpen, setCreateOpen] = useState(initialOpenNew);
  const [editingCase, setEditingCase] = useState<CaseRow | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);

  const memberNameMap = useMemo(
    () => new Map(firmMembers.map((m) => [m.id, m.full_name])),
    [firmMembers],
  );

  const filteredCases = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return cases.filter((item) => {
      if (statusFilter === "all_non_archived" && item.status === "archived") {
        return false;
      }
      if (
        statusFilter !== "all" &&
        statusFilter !== "all_non_archived" &&
        item.status !== statusFilter
      ) {
        return false;
      }

      if (!query) return true;
      return [
        item.title,
        item.case_number,
        item.cnr_number ?? "",
        item.court_name,
        item.petitioner,
        item.respondent,
      ].some((field) => field.toLowerCase().includes(query));
    });
  }, [cases, searchQuery, statusFilter]);

  async function handleArchiveToggle(caseItem: CaseRow) {
    setActionError(null);
    setArchivingId(caseItem.id);
    try {
      const nextArchived = caseItem.status !== "archived";
      const response = await fetch(`/api/cases/${caseItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: nextArchived }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setActionError(result.error ?? "Unable to update archive status.");
        return;
      }
      router.refresh();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update case status.",
      );
    } finally {
      setArchivingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Litigation Cases
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage matters, court stages, next hearing dates, and assigned
            chambers counsel.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          New Case
        </button>
      </div>

      {actionError ? (
        <ErrorBanner title="Case update error" message={actionError} />
      ) : null}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, Case/CNR no., court, or party..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { value: "all_non_archived", label: "Active & Open" },
            ...CASE_STATUS_OPTIONS,
            { value: "all", label: "All Matters" },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() =>
                setStatusFilter(
                  tab.value as "all_non_archived" | CaseStatus | "all",
                )
              }
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition",
                statusFilter === tab.value
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Case List */}
      {filteredCases.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title={
            cases.length === 0
              ? "No litigation cases yet"
              : "No cases match current filters"
          }
          description={
            cases.length === 0
              ? "Create your first matter to track court dates, assign counsel, and upload case PDFs."
              : "Adjust your search term or status filter to see matching matters."
          }
          action={
            cases.length === 0 ? (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                Create First Case
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Matter / Case No.</th>
                  <th className="px-5 py-3.5">Court &amp; Parties</th>
                  <th className="px-5 py-3.5">Status / Stage</th>
                  <th className="px-5 py-3.5">Next Hearing</th>
                  <th className="px-5 py-3.5">Docs &amp; Team</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredCases.map((item) => {
                  const assigned = membersByCase[item.id] ?? [];
                  const docCount = documentCountByCase[item.id] ?? 0;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="px-5 py-4 align-top">
                        <Link
                          href={`/cases/${item.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-700"
                        >
                          {item.title}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-medium text-slate-700">
                            {item.case_number}
                          </span>
                          {item.cnr_number ? (
                            <span className="font-mono text-slate-400">
                              CNR: {item.cnr_number}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {getCaseTypeLabel(item.case_type)}
                        </p>
                      </td>

                      <td className="px-5 py-4 align-top">
                        <p className="font-medium text-slate-800">
                          {item.court_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                          {item.petitioner}{" "}
                          <span className="text-slate-400">vs.</span>{" "}
                          {item.respondent}
                        </p>
                      </td>

                      <td className="px-5 py-4 align-top">
                        <div className="flex flex-col items-start gap-1.5">
                          <CaseStatusBadge status={item.status} />
                          <CaseStageBadge stage={item.stage} />
                        </div>
                      </td>

                      <td className="px-5 py-4 align-top text-xs font-medium text-slate-700">
                        {formatIndianDate(item.next_hearing_date)}
                      </td>

                      <td className="px-5 py-4 align-top text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-slate-400" />
                          <span>{docCount} PDF(s)</span>
                        </div>
                        <p className="mt-1 truncate max-w-[180px] text-slate-500">
                          {assigned.length > 0
                            ? assigned
                                .map(
                                  (a) =>
                                    memberNameMap.get(a.user_id) ?? "Member",
                                )
                                .join(", ")
                            : "Unassigned"}
                        </p>
                      </td>

                      <td className="px-5 py-4 align-top text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingCase(item)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="Edit case"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={archivingId === item.id}
                            onClick={() => handleArchiveToggle(item)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                            title={
                              item.status === "archived"
                                ? "Restore case"
                                : "Archive case"
                            }
                          >
                            {item.status === "archived" ? (
                              <ArchiveRestore className="h-4 w-4" />
                            ) : (
                              <Archive className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-slate-200 md:hidden">
            {filteredCases.map((item) => (
              <div key={item.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/cases/${item.id}`}
                      className="font-semibold text-slate-900 hover:text-indigo-700"
                    >
                      {item.title}
                    </Link>
                    <p className="mt-0.5 font-mono text-xs text-slate-600">
                      {item.case_number}
                      {item.cnr_number ? ` • ${item.cnr_number}` : ""}
                    </p>
                  </div>
                  <CaseStatusBadge status={item.status} />
                </div>

                <p className="text-xs text-slate-700">{item.court_name}</p>
                <p className="text-xs text-slate-500">
                  {item.petitioner} vs. {item.respondent}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <CaseStageBadge stage={item.stage} />
                    <span className="text-xs text-slate-500">
                      Next: {formatIndianDate(item.next_hearing_date)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingCase(item)}
                      className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      Edit
                    </button>
                    <Link
                      href={`/cases/${item.id}`}
                      className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {createOpen ? (
        <CaseFormModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          firmMembers={firmMembers}
          currentUserId={currentUserId}
        />
      ) : null}

      {editingCase ? (
        <CaseFormModal
          key={editingCase.id}
          open={Boolean(editingCase)}
          onClose={() => setEditingCase(null)}
          firmMembers={firmMembers}
          initialCase={editingCase}
          initialMembers={membersByCase[editingCase.id] ?? []}
          currentUserId={currentUserId}
        />
      ) : null}
    </div>
  );
}
