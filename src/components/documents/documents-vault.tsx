"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Download,
  ExternalLink,
  FileText,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  CaseRow,
  DocumentRow,
  ExtractionStatus,
} from "@/lib/types/database";
import { cn, formatBytes, formatDateTime } from "@/lib/utils";
import { DocumentUploadModal } from "@/components/documents/document-upload-modal";
import { EmptyState, ErrorBanner } from "@/components/ui/state-cards";
import { ExtractionStatusBadge } from "@/components/ui/status-badge";

export interface DocumentWithCase extends DocumentRow {
  caseTitle: string;
  caseNumber: string;
}

export function DocumentsVault({
  documents,
  cases,
  initialOpenUpload = false,
}: {
  documents: DocumentWithCase[];
  cases: Pick<CaseRow, "id" | "title" | "case_number">[];
  initialOpenUpload?: boolean;
}) {
  const router = useRouter();
  const [uploadOpen, setUploadOpen] = useState(initialOpenUpload);
  const [searchQuery, setSearchQuery] = useState("");
  const [caseFilter, setCaseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | ExtractionStatus>(
    "all",
  );
  const [busyDocId, setBusyDocId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (caseFilter !== "all" && doc.case_id !== caseFilter) return false;
      if (statusFilter !== "all" && doc.extraction_status !== statusFilter)
        return false;
      if (!q) return true;
      return [doc.title, doc.file_name, doc.caseTitle, doc.caseNumber].some(
        (field) => field.toLowerCase().includes(q),
      );
    });
  }, [documents, searchQuery, caseFilter, statusFilter]);

  async function handleDelete(doc: DocumentWithCase) {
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

  const ocrNeededCount = documents.filter((d) => d.requires_ocr).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Document Vault
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Private case PDFs with page-wise digital text extraction and OCR
            detection.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-slate-800"
        >
          <Upload className="h-4 w-4" />
          Upload PDF
        </button>
      </div>

      {ocrNeededCount > 0 ? (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong>{ocrNeededCount}</strong> uploaded PDF(s) contain scanned or
            image-only pages with no selectable text and are marked as requiring
            OCR.
          </p>
        </div>
      ) : null}

      {error ? <ErrorBanner title="Document action error" message={error} /> : null}

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by document title, filename, or case..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={caseFilter}
            onChange={(e) => setCaseFilter(e.target.value)}
            aria-label="Filter by case"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="all">All Cases</option>
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.case_number} — {c.title}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-1">
            {[
              { value: "all", label: "All Statuses" },
              { value: "extracted", label: "Extracted" },
              { value: "requires_ocr", label: "Requires OCR" },
              { value: "partial_ocr_required", label: "Partial OCR" },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() =>
                  setStatusFilter(tab.value as "all" | ExtractionStatus)
                }
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs font-medium",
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
      </div>

      {filteredDocuments.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title={
            documents.length === 0
              ? "No documents uploaded yet"
              : "No documents match your filters"
          }
          description={
            documents.length === 0
              ? "Upload petitions, written statements, annexures, or court orders in PDF format."
              : "Try clearing your search or status filter."
          }
          action={
            documents.length === 0 ? (
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                <Upload className="h-4 w-4" />
                Upload First PDF
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Document</th>
                  <th className="px-5 py-3.5">Case</th>
                  <th className="px-5 py-3.5">Extraction Status</th>
                  <th className="px-5 py-3.5">Pages &amp; Size</th>
                  <th className="px-5 py-3.5">Uploaded</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredDocuments.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-4 align-top">
                      <Link
                        href={`/documents/${doc.id}`}
                        className="font-semibold text-slate-900 hover:text-indigo-700"
                      >
                        {doc.title}
                      </Link>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">
                        {doc.file_name}
                      </p>
                    </td>

                    <td className="px-5 py-4 align-top">
                      <Link
                        href={`/cases/${doc.case_id}`}
                        className="text-sm font-medium text-slate-800 hover:text-indigo-700"
                      >
                        {doc.caseTitle}
                      </Link>
                      <p className="font-mono text-xs text-slate-500">
                        {doc.caseNumber}
                      </p>
                    </td>

                    <td className="px-5 py-4 align-top">
                      <ExtractionStatusBadge status={doc.extraction_status} />
                    </td>

                    <td className="px-5 py-4 align-top text-xs text-slate-600">
                      <p>
                        {doc.page_count} page(s) •{" "}
                        {formatBytes(doc.file_size_bytes)}
                      </p>
                      <p className="text-slate-500">
                        {doc.extracted_char_count.toLocaleString()} chars
                      </p>
                    </td>

                    <td className="px-5 py-4 align-top text-xs text-slate-500">
                      {formatDateTime(doc.created_at)}
                    </td>

                    <td className="px-5 py-4 align-top text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/documents/${doc.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          View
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
                          onClick={() => handleDelete(doc)}
                          className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                          title="Delete document"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {uploadOpen ? (
        <DocumentUploadModal
          open={uploadOpen}
          onClose={() => setUploadOpen(false)}
          cases={cases}
        />
      ) : null}
    </div>
  );
}
