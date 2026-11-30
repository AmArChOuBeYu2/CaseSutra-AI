"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  X,
} from "lucide-react";
import type { CaseRow, DocumentRow, ExtractionStatus } from "@/lib/types/database";
import { formatBytes } from "@/lib/utils";
import {
  ALLOWED_PDF_MIME_TYPE,
  MAX_PDF_FILE_SIZE_BYTES,
} from "@/lib/validations/documents";
import { ErrorBanner } from "@/components/ui/state-cards";

interface UploadOutcome {
  document: DocumentRow;
  extraction: {
    pageCount: number;
    extractionStatus: ExtractionStatus;
    requiresOcr: boolean;
    pagesWithText: number;
    pagesRequiringOcr: number;
    extractedCharCount: number;
  };
}

export function DocumentUploadModal({
  open,
  onClose,
  cases,
  defaultCaseId,
}: {
  open: boolean;
  onClose: () => void;
  cases: Pick<CaseRow, "id" | "title" | "case_number">[];
  defaultCaseId?: string;
}) {
  const router = useRouter();
  const [caseId, setCaseId] = useState(
    defaultCaseId ?? cases[0]?.id ?? "",
  );
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<UploadOutcome | null>(null);

  if (!open) return null;

  function handleFileChange(selected: File | null) {
    setError(null);
    setOutcome(null);
    if (!selected) {
      setFile(null);
      return;
    }

    const lowerName = selected.name.toLowerCase();
    if (
      selected.type !== ALLOWED_PDF_MIME_TYPE &&
      selected.type !== "application/x-pdf" &&
      !lowerName.endsWith(".pdf")
    ) {
      setError("Only PDF files (.pdf) are supported.");
      setFile(null);
      return;
    }

    if (selected.size <= 0) {
      setError("The selected PDF file is empty.");
      setFile(null);
      return;
    }

    if (selected.size > MAX_PDF_FILE_SIZE_BYTES) {
      setError("File exceeds the 25 MB limit.");
      setFile(null);
      return;
    }

    setFile(selected);
    if (!title.trim()) {
      setTitle(selected.name.replace(/\.pdf$/i, "").trim());
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!caseId) {
      setError("Select a case to associate with this document.");
      return;
    }
    if (!file) {
      setError("Choose a PDF file to upload.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("caseId", caseId);
      formData.append(
        "title",
        title.trim() || file.name.replace(/\.pdf$/i, "").trim(),
      );
      formData.append("file", file);

      const response = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as UploadOutcome & {
        error?: string;
      };

      if (!response.ok) {
        setError(payload.error ?? "Upload or extraction failed.");
        return;
      }

      setOutcome(payload);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error during PDF upload.",
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="upload-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              Upload Legal PDF
            </h2>
            <p className="text-xs text-slate-500">
              Stored privately in Supabase Storage with page-wise text
              extraction.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close upload modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {cases.length === 0 ? (
            <div className="space-y-4">
              <ErrorBanner
                title="No cases available"
                message="Create a litigation case before uploading PDF documents."
              />
              <div className="flex justify-end">
                <Link
                  href="/cases?new=1"
                  onClick={onClose}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
                >
                  Create Case First
                </Link>
              </div>
            </div>
          ) : outcome ? (
            <div className="space-y-4">
              {outcome.extraction.extractionStatus === "requires_ocr" ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                    <div>
                      <p className="font-semibold">
                        Uploaded — Requires OCR (No Selectable Text Found)
                      </p>
                      <p className="mt-1 text-amber-900">
                        The PDF ({outcome.extraction.pageCount} page(s)) was
                        saved to private storage, but appears to be a scanned or
                        image-only document. Text extraction was{" "}
                        <strong>not</strong> completed and this file is marked
                        as <strong>Requires OCR</strong>.
                      </p>
                    </div>
                  </div>
                </div>
              ) : outcome.extraction.extractionStatus ===
                "partial_ocr_required" ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                    <div>
                      <p className="font-semibold">
                        Uploaded — Partial Text Extracted (OCR Needed on{" "}
                        {outcome.extraction.pagesRequiringOcr} Page(s))
                      </p>
                      <p className="mt-1 text-amber-900">
                        Extracted text on {outcome.extraction.pagesWithText} of{" "}
                        {outcome.extraction.pageCount} pages (
                        {outcome.extraction.extractedCharCount.toLocaleString()}{" "}
                        characters).{" "}
                        {outcome.extraction.pagesRequiringOcr} page(s) have no
                        selectable text.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <p className="font-semibold">
                        Uploaded &amp; Digital Text Extracted
                      </p>
                      <p className="mt-1 text-emerald-900">
                        Saved to private storage and extracted{" "}
                        {outcome.extraction.extractedCharCount.toLocaleString()}{" "}
                        characters across {outcome.extraction.pageCount} page(s).
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOutcome(null);
                    setFile(null);
                    setTitle("");
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Upload Another
                </button>
                <Link
                  href={`/documents/${outcome.document.id}`}
                  onClick={onClose}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Inspect Pages
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error ? <ErrorBanner title="Upload failed" message={error} /> : null}

              <div>
                <label
                  htmlFor="upload-case"
                  className="block text-sm font-medium text-slate-700"
                >
                  Target Litigation Case *
                </label>
                <select
                  id="upload-case"
                  value={caseId}
                  disabled={Boolean(defaultCaseId)}
                  onChange={(e) => setCaseId(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 disabled:bg-slate-100"
                >
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.case_number} — {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="doc-title"
                  className="block text-sm font-medium text-slate-700"
                >
                  Document Title *
                </label>
                <input
                  id="doc-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Written Statement of Respondent No. 1"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="pdf-file"
                  className="block text-sm font-medium text-slate-700"
                >
                  PDF Document (Max 25 MB) *
                </label>
                <label
                  htmlFor="pdf-file"
                  className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-7 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30"
                >
                  <FileUp className="h-7 w-7 text-slate-500" />
                  <p className="mt-2 text-sm font-medium text-slate-800">
                    {file ? file.name : "Select a PDF file from your computer"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {file
                      ? `${formatBytes(file.size)} • Ready for extraction`
                      : "Digital PDFs extract text per page; image scans are flagged for OCR."}
                  </p>
                  <input
                    id="pdf-file"
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) =>
                      handleFileChange(e.target.files?.[0] ?? null)
                    }
                    className="sr-only"
                  />
                </label>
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
                  disabled={uploading || !file}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {uploading ? "Uploading & Extracting..." : "Upload & Extract"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
