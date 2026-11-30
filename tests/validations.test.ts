import { describe, expect, it } from "vitest";
import { sanitizePdfFileName } from "@/lib/utils";
import { loginSchema, signupSchema } from "@/lib/validations/auth";
import { createCaseSchema, updateCaseSchema } from "@/lib/validations/cases";
import {
  MAX_PDF_FILE_SIZE_BYTES,
  uploadDocumentMetadataSchema,
  validatePdfUploadMeta,
} from "@/lib/validations/documents";

describe("Auth & case Zod schemas", () => {
  it("validates login and signup payloads", () => {
    expect(
      loginSchema.safeParse({
        email: "counsel@chambers.in",
        password: "strongpassword123",
      }).success,
    ).toBe(true);

    expect(
      signupSchema.safeParse({
        fullName: "Adv. Arjun Mehta",
        firmName: "Mehta Chambers",
        email: "arjun@mehtachambers.in",
        password: "strongpassword123",
      }).success,
    ).toBe(true);

    expect(
      signupSchema.safeParse({
        fullName: "A",
        firmName: "M",
        email: "bad-email",
        password: "123",
      }).success,
    ).toBe(false);
  });

  it("validates Indian litigation case creation and archive updates", () => {
    const validCase = createCaseSchema.safeParse({
      title: "Bharat Heavy Engineering vs. State of Maharashtra",
      caseNumber: "W.P. 1420/2026",
      cnrNumber: "MHHC010099112026",
      courtName: "High Court of Bombay",
      caseType: "writ",
      petitioner: "Bharat Heavy Engineering Ltd.",
      respondent: "State of Maharashtra",
      status: "active",
      stage: "pleadings",
      nextHearingDate: "2026-12-15",
      members: [
        {
          userId: "550e8400-e29b-41d4-a716-446655440000",
          caseRole: "lead_counsel",
        },
      ],
    });
    expect(validCase.success).toBe(true);

    const invalidDate = createCaseSchema.safeParse({
      title: "Sample Suit",
      caseNumber: "CS 12/2026",
      courtName: "Saket District Court",
      caseType: "civil",
      petitioner: "A",
      respondent: "B",
      nextHearingDate: "15-12-2026",
    });
    expect(invalidDate.success).toBe(false);

    expect(updateCaseSchema.safeParse({ archived: true }).success).toBe(true);
  });
});

describe("Document upload & filename validation", () => {
  const validPdfHeader = new TextEncoder().encode("%PDF-1.7\n1 0 obj\n<<>>");

  it("validates document metadata and PDF magic bytes", () => {
    expect(
      uploadDocumentMetadataSchema.safeParse({
        caseId: "550e8400-e29b-41d4-a716-446655440000",
        title: "Interim Stay Order dated 10.11.2026",
      }).success,
    ).toBe(true);

    expect(
      validatePdfUploadMeta({
        fileName: "order.pdf",
        mimeType: "application/pdf",
        sizeBytes: validPdfHeader.byteLength,
        bytes: validPdfHeader,
      }),
    ).toEqual({ ok: true });
  });

  it("rejects spoofed non-PDF bytes, oversized files, and bad MIME types", () => {
    const fakePdf = new TextEncoder().encode("<html>not a pdf</html>");
    expect(
      validatePdfUploadMeta({
        fileName: "spoofed.pdf",
        mimeType: "application/pdf",
        sizeBytes: fakePdf.byteLength,
        bytes: fakePdf,
      }).ok,
    ).toBe(false);

    expect(
      validatePdfUploadMeta({
        fileName: "huge.pdf",
        mimeType: "application/pdf",
        sizeBytes: MAX_PDF_FILE_SIZE_BYTES + 1,
        bytes: validPdfHeader,
      }).ok,
    ).toBe(false);

    expect(
      validatePdfUploadMeta({
        fileName: "notes.txt",
        mimeType: "text/plain",
        sizeBytes: validPdfHeader.byteLength,
        bytes: validPdfHeader,
      }).ok,
    ).toBe(false);
  });

  it("sanitizes unsafe path characters in PDF filenames", () => {
    expect(sanitizePdfFileName("../../Secret Order (Final).PDF")).toBe(
      "Secret-Order-Final.pdf",
    );
  });
});
