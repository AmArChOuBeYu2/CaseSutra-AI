import { extractText, getDocumentProxy, inspectPages } from "unpdf";
import type { ExtractionStatus } from "@/lib/types/database";

const MIN_SELECTABLE_ALPHANUM_CHARS = 15;

export interface ExtractedPdfPage {
  pageNumber: number;
  textContent: string;
  charCount: number;
  hasSelectableText: boolean;
  imageCount: number;
  imageCoverage: number;
}

export interface PdfExtractionResult {
  pageCount: number;
  pages: ExtractedPdfPage[];
  extractionStatus: Extract<
    ExtractionStatus,
    "extracted" | "partial_ocr_required" | "requires_ocr"
  >;
  requiresOcr: boolean;
  extractedCharCount: number;
  pagesWithText: number;
  pagesRequiringOcr: number;
}

export class PdfExtractionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PdfExtractionError";
  }
}

export function normalizeExtractedPageText(rawText: string): string {
  return rawText
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countAlphaNumericChars(text: string): number {
  const matches = text.match(/[\p{L}\p{N}]/gu);
  return matches ? matches.length : 0;
}

export function classifyDocumentExtraction(pages: ExtractedPdfPage[]): {
  extractionStatus: PdfExtractionResult["extractionStatus"];
  requiresOcr: boolean;
  pagesWithText: number;
  pagesRequiringOcr: number;
  extractedCharCount: number;
} {
  const pagesWithText = pages.filter((p) => p.hasSelectableText).length;
  const pagesRequiringOcr = pages.length - pagesWithText;
  const extractedCharCount = pages.reduce((sum, p) => sum + p.charCount, 0);

  if (pages.length === 0 || pagesWithText === 0) {
    return {
      extractionStatus: "requires_ocr",
      requiresOcr: true,
      pagesWithText: 0,
      pagesRequiringOcr: pages.length,
      extractedCharCount,
    };
  }

  if (pagesWithText < pages.length) {
    return {
      extractionStatus: "partial_ocr_required",
      requiresOcr: true,
      pagesWithText,
      pagesRequiringOcr,
      extractedCharCount,
    };
  }

  return {
    extractionStatus: "extracted",
    requiresOcr: false,
    pagesWithText,
    pagesRequiringOcr: 0,
    extractedCharCount,
  };
}

export async function extractPdfPages(
  pdfBytes: Uint8Array,
): Promise<PdfExtractionResult> {
  if (!pdfBytes || pdfBytes.byteLength === 0) {
    throw new PdfExtractionError("Cannot extract text from an empty PDF.");
  }

  let pdfProxy: Awaited<ReturnType<typeof getDocumentProxy>> | null = null;

  try {
    pdfProxy = await getDocumentProxy(new Uint8Array(pdfBytes));
    const totalPages = pdfProxy.numPages;

    if (!Number.isFinite(totalPages) || totalPages <= 0) {
      throw new PdfExtractionError("PDF document contains no readable pages.");
    }

    const [textResult, inspectionResult] = await Promise.all([
      extractText(pdfProxy, { mergePages: false }),
      inspectPages(pdfProxy).catch(() => null),
    ]);

    const rawPages = Array.isArray(textResult.text) ? textResult.text : [];
    const pages: ExtractedPdfPage[] = [];

    for (let index = 0; index < totalPages; index += 1) {
      const normalized = normalizeExtractedPageText(rawPages[index] ?? "");
      const alphaNumCount = countAlphaNumericChars(normalized);
      const nonWhitespaceCount = normalized.replace(/\s+/g, "").length;
      const inspection = inspectionResult?.pages[index];

      const hasSelectableText = alphaNumCount >= MIN_SELECTABLE_ALPHANUM_CHARS;

      pages.push({
        pageNumber: index + 1,
        textContent: normalized,
        charCount: nonWhitespaceCount,
        hasSelectableText,
        imageCount: inspection?.imageCount ?? 0,
        imageCoverage: inspection?.imageCoverage ?? 0,
      });
    }

    const summary = classifyDocumentExtraction(pages);

    return {
      pageCount: totalPages,
      pages,
      ...summary,
    };
  } catch (error) {
    if (error instanceof PdfExtractionError) {
      throw error;
    }
    const message =
      error instanceof Error ? error.message : "Unknown PDF parsing error";
    if (/password/i.test(message)) {
      throw new PdfExtractionError(
        "Password-protected PDFs cannot be extracted in Phase 1. Remove the password and re-upload.",
      );
    }
    throw new PdfExtractionError(`Unable to parse PDF document: ${message}`);
  } finally {
    if (pdfProxy) {
      const disposable = pdfProxy as unknown as {
        destroy?: () => Promise<void> | void;
        cleanup?: () => Promise<void> | void;
      };
      if (typeof disposable.destroy === "function") {
        await Promise.resolve(disposable.destroy()).catch(() => undefined);
      } else if (typeof disposable.cleanup === "function") {
        await Promise.resolve(disposable.cleanup()).catch(() => undefined);
      }
    }
  }
}
