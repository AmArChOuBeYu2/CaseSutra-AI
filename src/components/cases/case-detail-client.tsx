"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CalendarClock,
  Download,
  ExternalLink,
  FileText,
  Pencil,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  getCaseMemberRoleLabel,
  getCaseTypeLabel,
} from "@/lib/constants/legal";
import type { CaseRow, DocumentRow, ProfileRow } from "@/lib/types/database";
import { formatBytes, formatDateTime, formatIndianDate } from "@/lib/utils";
import {
  CaseFormModal,
  type ExistingMemberAssignment,
} from "@/components/cases/case-form-modal";
import { DocumentUploadModal } from "@/components/documents/document-upload-modal";
import { EmptyState, ErrorBanner } from "@/components/ui/state-cards";
import {
  CaseStageBadge,
  CaseStatusBadge,
  ExtractionStatusBadge,
} from "@/components/ui/status-badge";

export function CaseDetailClient({
  caseRecord,
  members,
  firmMembers,
  documents,
  currentUserId,
}: {
  caseRecord: CaseRow;
  members: ExistingMemberAssignment[];
  firmMembers: Pick<ProfileRow, "id" | "full_name" | "email" | "role">[];
  documents: DocumentRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [busyDocId, setBusyDocId] = useState<string | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [deletingCase, setDeletingCase] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const firmMemberLookup = new Map(firmMembers.map((m) => [m.id, m]));

  async function handleArchiveToggle() {
    setError(null);
    setArchiving(true);
    try {
      const response = await fetch(`/api/cases/${caseRecord.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: caseRecord.status !== "archived" }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Failed to update case archive status.");
        return;
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update case status.",
      );
    } finally {
      setArchiving(false);
    }
  }

  async function handleDeleteCase() {
    if (
      !window.confirm(
        `Permanently delete "${caseRecord.title}" and all ${documents.length} linked document(s)? This cannot be undone.`,
      )
    ) {
      return;
    }

    setError(null);
    setDeletingCase(true);
    try {
      const response = await fetch(`/api/cases/${caseRecord.id}`, {
        method: "DELETE",
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Unable to delete case.");
        return;
      }
      router.push("/cases");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error deleting case.",
      );
    } finally {
      setDeletingCase(false);
    }
  }

  async function handleDeleteDocument(doc: DocumentRow) {
    if (
      !window.confirm(
        `Delete "${doc.title}" from private storage and remove extracted pages?`,
      )
    ) {
      return;
    }

    setError(null);
    setBusyDocId(doc.id);
    try {
      const response = await fetch(`/api/documents/${doc.id}`, {
        method: "DELETE",
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Unable to delete document.");
        return;
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete document.",
      );
    } finally {
      setBusyDocId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/cases"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Cases
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            disabled={archiving}
            onClick={handleArchiveToggle}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {caseRecord.status === "archived" ? (
              <>
                <ArchiveRestore className="h-4 w-4" />
                Restore
              </>
            ) : (
              <>
                <Archive className="h-4 w-4" />
                Archive
              </>
            )}
          </button>
          <button
            type="button"
            disabled={deletingCase}
            onClick={handleDeleteCase}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      {error ? <ErrorBanner title="Action failed" message={error} /> : null}

      {/* Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <CaseStatusBadge status={caseRecord.status} />
              <CaseStageBadge stage={caseRecord.stage} />
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                {getCaseTypeLabel(caseRecord.case_type)}
              </span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {caseRecord.title}
            </h1>
            <p className="text-sm text-slate-600">
              <span className="font-mono font-medium text-slate-800">
                {caseRecord.case_number}
              </span>
              {caseRecord.cnr_number ? (
                <span className="ml-3 font-mono text-slate-500">
                  CNR: {caseRecord.cnr_number}
                </span>
              ) : null}
              <span className="mx-2 text-slate-300">•</span>
              <span>{caseRecord.court_name}</span>
            </p>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 text-right">
            <div className="flex items-center justify-end gap-1.5 text-xs font-medium uppercase tracking-wider text-amber-800">
              <CalendarClock className="h-3.5 w-3.5" />
              Next Hearing
            </div>
            <p className="mt-1 text-base font-semibold text-slate-900">
              {formatIndianDate(caseRecord.next_hearing_date)}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Petitioner / Appellant
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {caseRecord.petitioner}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Respondent / Defendant
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {caseRecord.respondent}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Last Updated
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {formatDateTime(caseRecord.updated_at)}
            </p>
          </div>
        </div>

        {caseRecord.notes ? (
          <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Matter Notes
            </p>
            <p className="mt-1 whitespace-pre-wrap">{caseRecord.notes}</p>
          </div>
        ) : null}
      </div>

      {/* Main Split: Documents + Team */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Case Documents */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Case Documents ({documents.length})
              </h2>
              <p className="text-xs text-slate-500">
                Uploaded PDFs are stored privately and extracted page-by-page.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              <Upload className="h-4 w-4" />
              Upload PDF
            </button>
          </div>

          {documents.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="No documents uploaded for this case"
              description="Upload pleadings, petitions, written statements, or court orders in PDF format to inspect extracted text page-by-page."
              action={
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                  <Upload className="h-4 w-4" />
                  Upload Case PDF
                </button>
              }
            />
          ) : (
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-xs">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/documents/${doc.id}`}
                        className="truncate font-semibold text-slate-900 hover:text-indigo-700"
                      >
                        {doc.title}
                      </Link>
                      <ExtractionStatusBadge status={doc.extraction_status} />
                    </div>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{doc.file_name}</span> •{" "}
                      {formatBytes(doc.file_size_bytes)} • {doc.page_count}{" "}
                      page(s) • {doc.extracted_char_count.toLocaleString()}{" "}
                      chars extracted
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link
                      href={`/documents/${doc.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Inspect
                    </Link>
                    <a
                      href={`/api/documents/${doc.id}/file?download=1`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                      title="Download PDF"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      disabled={busyDocId === doc.id}
                      onClick={() => handleDeleteDocument(doc)}
                      className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                      title="Delete document"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Assigned Team */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Assigned Counsel
            </h2>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="text-xs font-medium text-indigo-700 hover:text-indigo-600"
            >
              Manage team
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            {members.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Users className="h-4 w-4" />
                <span>No counsel assigned yet.</span>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {members.map((member) => {
                  const profile = firmMemberLookup.get(member.user_id);
                  return (
                    <li
                      key={member.user_id}
                      className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {profile?.full_name ?? "Team Member"}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {profile?.email ?? ""}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {getCaseMemberRoleLabel(member.case_role)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {editOpen ? (
        <CaseFormModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          firmMembers={firmMembers}
          initialCase={caseRecord}
          initialMembers={members}
          currentUserId={currentUserId}
        />
      ) : null}

      {uploadOpen ? (
        <DocumentUploadModal
          open={uploadOpen}
          onClose={() => setUploadOpen(false)}
          cases={[caseRecord]}
          defaultCaseId={caseRecord.id}
        />
      ) : null}
    </div>
  );
}
