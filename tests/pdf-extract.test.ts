import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { PdfExtractionError, extractPdfPages } from "@/lib/pdf/extract";

async function buildDigitalPdf(pageTexts: string[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);

  for (const text of pageTexts) {
    const page = doc.addPage([595, 842]);
    if (text.length > 0) {
      page.drawText(text, {
        x: 50,
        y: 760,
        size: 12,
        font,
      });
    }
  }

  return doc.save();
}

describe("PDF page-wise text extraction and scanned PDF detection", () => {
  it("extracts multi-page digital legal PDF text with exact page numbers", async () => {
    const bytes = await buildDigitalPdf([
      "IN THE HIGH COURT OF DELHI AT NEW DELHI. Writ Petition No. 4821 of 2026.",
      "ORDER DATED 14 NOVEMBER 2026: Issue notice to the Respondent returnable in four weeks.",
    ]);

    const result = await extractPdfPages(bytes);

    expect(result.pageCount).toBe(2);
    expect(result.extractionStatus).toBe("extracted");
    expect(result.requiresOcr).toBe(false);
    expect(result.pagesWithText).toBe(2);
    expect(result.pagesRequiringOcr).toBe(0);
    expect(result.pages[0].pageNumber).toBe(1);
    expect(result.pages[0].hasSelectableText).toBe(true);
    expect(result.pages[0].textContent).toContain("HIGH COURT OF DELHI");
    expect(result.pages[1].pageNumber).toBe(2);
    expect(result.pages[1].hasSelectableText).toBe(true);
    expect(result.pages[1].textContent).toContain("Issue notice");
  });

  it("marks zero-text / scanned PDFs as requires_ocr and never reports extraction success", async () => {
    const bytes = await buildDigitalPdf(["", ""]);

    const result = await extractPdfPages(bytes);

    expect(result.pageCount).toBe(2);
    expect(result.extractionStatus).toBe("requires_ocr");
    expect(result.requiresOcr).toBe(true);
    expect(result.pagesWithText).toBe(0);
    expect(result.pagesRequiringOcr).toBe(2);
    expect(result.extractedCharCount).toBe(0);
    expect(result.pages.every((page) => !page.hasSelectableText)).toBe(true);
  });

  it("marks mixed PDFs (digital + scanned pages) as partial_ocr_required", async () => {
    const bytes = await buildDigitalPdf([
      "Plaint filed under Order VII Rule 1 of the Code of Civil Procedure, 1908.",
      "",
    ]);

    const result = await extractPdfPages(bytes);

    expect(result.pageCount).toBe(2);
    expect(result.extractionStatus).toBe("partial_ocr_required");
    expect(result.requiresOcr).toBe(true);
    expect(result.pagesWithText).toBe(1);
    expect(result.pagesRequiringOcr).toBe(1);
    expect(result.pages[0].hasSelectableText).toBe(true);
    expect(result.pages[1].hasSelectableText).toBe(false);
  });

  it("throws PdfExtractionError on corrupted or invalid PDF bytes", async () => {
    const invalidBytes = new TextEncoder().encode("not a real pdf binary");
    await expect(extractPdfPages(invalidBytes)).rejects.toThrow(
      PdfExtractionError,
    );
  });
});
