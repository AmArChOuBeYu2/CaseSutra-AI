"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Search,
  Trash2,
} from "lucide-react";
import type { DocumentPageRow, DocumentRow } from "@/lib/types/database";
import { cn, formatBytes, formatDateTime } from "@/lib/utils";
import { ErrorBanner } from "@/components/ui/state-cards";
import { ExtractionStatusBadge } from "@/components/ui/status-badge";

export function DocumentViewer({
  document,
  caseInfo,
  pages,
}: {
  document: DocumentRow;
  caseInfo: {
    id: string;
    title: string;
    case_number: string;
    court_name: string;
  } | null;
  pages: DocumentPageRow[];
}) {
  const router = useRouter();
  const [selectedPage, setSelectedPage] = useState<number>(
    pages[0]?.page_number ?? 1,
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"text" | "pdf">("text");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredPages = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter((p) => p.text_content.toLowerCase().includes(q));
  }, [pages, searchTerm]);

  const currentPage =
    pages.find((p) => p.page_number === selectedPage) ?? pages[0];

  async function handleDelete() {
    if (
      !window.confirm(
        `Delete "${document.title}" from private storage and remove all extracted pages?`,
      )
    ) {
      return;
    }

    setError(null);
    setDeleting(true);
    try {
      const response = await fetch(`/api/documents/${document.id}`, {
        method: "DELETE",
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Failed to delete document.");
        return;
      }

      if (caseInfo) {
        router.push(`/cases/${caseInfo.id}`);
      } else {
        router.push("/documents");
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete document.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const fileUrl = `/api/documents/${document.id}/file`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={caseInfo ? `/cases/${caseInfo.id}` : "/documents"}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {caseInfo ? `Back to ${caseInfo.case_number}` : "Back to Documents"}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-4 w-4" />
            Open PDF
          </a>
          <a
            href={`${fileUrl}?download=1`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Download
          </a>
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>

      {error ? <ErrorBanner title="Delete error" message={error} /> : null}

      {/* Document Summary Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <ExtractionStatusBadge status={document.extraction_status} />
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                {document.page_count} page(s)
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                {formatBytes(document.file_size_bytes)}
              </span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {document.title}
            </h1>
            <p className="text-xs text-slate-500">
              <span className="font-mono">{document.file_name}</span>
              {caseInfo ? (
                <>
                  <span className="mx-2">•</span>
                  <Link
                    href={`/cases/${caseInfo.id}`}
                    className="font-medium text-indigo-700 hover:underline"
                  >
                    {caseInfo.case_number} ({caseInfo.court_name})
                  </Link>
                </>
              ) : null}
              <span className="mx-2">•</span>
              Uploaded {formatDateTime(document.created_at)}
            </p>
          </div>
        </div>

        {document.extraction_status === "requires_ocr" ? (
          <div className="mt-4 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">
                Scanned / Image-Only PDF — OCR Required
              </p>
              <p className="mt-0.5 text-amber-900">
                No selectable digital text was detected across all{" "}
                {document.page_count} page(s). The original PDF is safely stored
                and viewable below, and OCR support can process these pages in
                Phase 2.
              </p>
            </div>
          </div>
        ) : document.extraction_status === "partial_ocr_required" ? (
          <div className="mt-4 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">
                Partial Text Extracted — Some Pages Require OCR
              </p>
              <p className="mt-0.5 text-amber-900">
                Pages marked without selectable text appear to be scanned images
                and will require OCR.
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {/* Mobile Tab Toggle */}
      <div className="flex gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setActiveTab("text")}
          className={cn(
            "flex-1 rounded-lg py-2 text-sm font-medium",
            activeTab === "text"
              ? "bg-slate-900 text-white"
              : "border border-slate-300 bg-white text-slate-700",
          )}
        >
          Extracted Pages ({pages.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("pdf")}
          className={cn(
            "flex-1 rounded-lg py-2 text-sm font-medium",
            activeTab === "pdf"
              ? "bg-slate-900 text-white"
              : "border border-slate-300 bg-white text-slate-700",
          )}
        >
          Original PDF
        </button>
      </div>

      {/* Split Inspector */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Page-wise Extracted Text */}
        <div
          className={cn(
            "lg:col-span-6 space-y-4",
            activeTab === "pdf" ? "hidden lg:block" : "block",
          )}
        >
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
                Page-Wise Extracted Text
              </h2>
              <div className="relative sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search inside text..."
                  className="w-full rounded-lg border border-slate-300 py-1.5 pl-8 pr-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Page Selector Pills */}
            {pages.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
                {filteredPages.map((p) => (
                  <button
                    key={p.page_number}
                    type="button"
                    onClick={() => setSelectedPage(p.page_number)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-medium transition",
                      selectedPage === p.page_number
                        ? "bg-slate-900 text-white"
                        : p.has_selectable_text
                          ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          : "bg-amber-50 text-amber-800 ring-1 ring-amber-300",
                    )}
                  >
                    Pg {p.page_number}
                    {!p.has_selectable_text ? " (OCR)" : ""}
                  </button>
                ))}
              </div>
            ) : null}

            {/* Active Page Text */}
            {currentPage ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    Page {currentPage.page_number} of {document.page_count}
                  </span>
                  <span>
                    {currentPage.char_count.toLocaleString()} non-whitespace
                    chars
                  </span>
                </div>

                {currentPage.has_selectable_text ? (
                  <pre className="max-h-[540px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-sans text-sm leading-relaxed text-slate-800">
                    {currentPage.text_content}
                  </pre>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-amber-300 bg-amber-50/70 px-6 py-12 text-center">
                    <FileText className="h-7 w-7 text-amber-700" />
                    <p className="mt-3 text-sm font-semibold text-amber-950">
                      No selectable text on Page {currentPage.page_number}
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-amber-800">
                      This page appears to be scanned or image-based. OCR
                      processing is required before text can be indexed.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No page records available for this document.
              </p>
            )}
          </div>
        </div>

        {/* Original PDF Preview */}
        <div
          className={cn(
            "lg:col-span-6",
            activeTab === "text" ? "hidden lg:block" : "block",
          )}
        >
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Original Private PDF Preview
              </span>
              <span className="text-xs text-slate-400">
                Authorized session stream
              </span>
            </div>
            <iframe
              src={fileUrl}
              title={document.title}
              className="h-[640px] w-full bg-slate-100"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
