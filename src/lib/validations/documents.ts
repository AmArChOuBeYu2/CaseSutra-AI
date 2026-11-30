import { z } from "zod";

export const MAX_PDF_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const ALLOWED_PDF_MIME_TYPE = "application/pdf";

export const extractionStatusEnum = z.enum([
  "pending",
  "extracted",
  "partial_ocr_required",
  "requires_ocr",
  "failed",
]);

export const uploadDocumentMetadataSchema = z.object({
  caseId: z.string().uuid("Valid case ID is required"),
  title: z
    .string()
    .trim()
    .min(1, "Document title is required")
    .max(240, "Document title must be under 240 characters"),
});

export function hasPdfMagicSignature(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 5) return false;
  const headerSlice = bytes.subarray(0, Math.min(1024, bytes.byteLength));
  const decoded = new TextDecoder("latin1").decode(headerSlice);
  return decoded.includes("%PDF-");
}

export function validatePdfUploadMeta(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  bytes: Uint8Array;
}): { ok: true } | { ok: false; error: string } {
  const { fileName, mimeType, sizeBytes, bytes } = params;

  if (sizeBytes <= 0 || bytes.byteLength <= 0) {
    return { ok: false, error: "Uploaded PDF file is empty." };
  }

  if (sizeBytes > MAX_PDF_FILE_SIZE_BYTES) {
    return {
      ok: false,
      error: "PDF exceeds the maximum allowed size of 25 MB.",
    };
  }

  const normalizedMime = mimeType.toLowerCase().trim();
  const hasPdfExtension = fileName.toLowerCase().trim().endsWith(".pdf");

  if (
    normalizedMime &&
    normalizedMime !== ALLOWED_PDF_MIME_TYPE &&
    normalizedMime !== "application/x-pdf" &&
    !(normalizedMime === "application/octet-stream" && hasPdfExtension)
  ) {
    return { ok: false, error: "Only PDF documents (application/pdf) are allowed." };
  }

  if (!hasPdfExtension && normalizedMime !== ALLOWED_PDF_MIME_TYPE) {
    return { ok: false, error: "File must have a .pdf extension." };
  }

  if (!hasPdfMagicSignature(bytes)) {
    return {
      ok: false,
      error: "File content is not a valid PDF (missing %PDF- signature).",
    };
  }

  return { ok: true };
}
