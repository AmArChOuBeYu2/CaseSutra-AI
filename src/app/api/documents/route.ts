import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, jsonError, uuidSchema } from "@/lib/api-response";
import { getApiAuthContext } from "@/lib/auth";
import { extractPdfPages } from "@/lib/pdf/extract";
import { sanitizePdfFileName } from "@/lib/utils";
import {
  ALLOWED_PDF_MIME_TYPE,
  extractionStatusEnum,
  uploadDocumentMetadataSchema,
  validatePdfUploadMeta,
} from "@/lib/validations/documents";

export async function GET(request: NextRequest) {
  try {
    const { supabase, profile } = await getApiAuthContext();
    const caseId = request.nextUrl.searchParams.get("caseId");
    const status = request.nextUrl.searchParams.get("status");

    let query = supabase
      .from("documents")
      .select("*, cases(id, title, case_number)")
      .eq("firm_id", profile.firm_id)
      .order("created_at", { ascending: false });

    if (caseId) {
      query = query.eq("case_id", uuidSchema.parse(caseId));
    }
    if (status && status !== "all") {
      query = query.eq("extraction_status", extractionStatusEnum.parse(status));
    }

    const { data, error } = await query;
    if (error) {
      return jsonError(error.message, 400);
    }

    return NextResponse.json({ documents: data ?? [] });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user, profile } = await getApiAuthContext();
    const formData = await request.formData();

    const fileEntry = formData.get("file");
    const rawCaseId = String(formData.get("caseId") ?? "");
    const rawTitle = String(formData.get("title") ?? "");

    if (!(fileEntry instanceof File)) {
      return jsonError("A PDF file is required.", 400);
    }

    const metadata = uploadDocumentMetadataSchema.parse({
      caseId: rawCaseId,
      title:
        rawTitle.trim() || fileEntry.name.replace(/\.pdf$/i, "").trim() || "",
    });

    // Verify target case exists inside caller's firm before processing or uploading
    const { data: targetCase, error: caseError } = await supabase
      .from("cases")
      .select("id, firm_id")
      .eq("id", metadata.caseId)
      .eq("firm_id", profile.firm_id)
      .maybeSingle();

    if (caseError) {
      return jsonError(caseError.message, 400);
    }
    if (!targetCase) {
      return jsonError(
        "Target case not found or does not belong to your firm.",
        404,
      );
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    const fileCheck = validatePdfUploadMeta({
      fileName: fileEntry.name,
      mimeType: fileEntry.type,
      sizeBytes: fileEntry.size,
      bytes,
    });

    if (!fileCheck.ok) {
      return jsonError(fileCheck.error, 400);
    }

    // Extract digital text page-by-page and detect scanned/image-only PDFs
    const extraction = await extractPdfPages(bytes);

    const documentId = crypto.randomUUID();
    const safeFileName = sanitizePdfFileName(fileEntry.name);
    const storagePath = `${profile.firm_id}/${metadata.caseId}/${documentId}/${safeFileName}`;

    const { error: uploadError } = await supabase.storage
      .from("case-documents")
      .upload(storagePath, bytes, {
        contentType: ALLOWED_PDF_MIME_TYPE,
        upsert: false,
      });

    if (uploadError) {
      return jsonError(
        `Private storage upload failed: ${uploadError.message}`,
        500,
      );
    }

    const { data: createdDocument, error: docInsertError } = await supabase
      .from("documents")
      .insert({
        id: documentId,
        firm_id: profile.firm_id,
        case_id: metadata.caseId,
        uploaded_by: user.id,
        title: metadata.title,
        file_name: safeFileName,
        storage_bucket: "case-documents",
        storage_path: storagePath,
        mime_type: ALLOWED_PDF_MIME_TYPE,
        file_size_bytes: fileEntry.size,
        page_count: extraction.pageCount,
        extraction_status: extraction.extractionStatus,
        requires_ocr: extraction.requiresOcr,
        extracted_char_count: extraction.extractedCharCount,
        document_category: "unclassified",
      })
      .select("*")
      .single();

    if (docInsertError || !createdDocument) {
      await supabase.storage.from("case-documents").remove([storagePath]);
      return jsonError(
        `Failed to save document metadata: ${docInsertError?.message ?? "Unknown error"}`,
        500,
      );
    }

    const pageRows = extraction.pages.map((page) => ({
      firm_id: profile.firm_id,
      document_id: createdDocument.id,
      page_number: page.pageNumber,
      text_content: page.textContent,
      char_count: page.charCount,
      has_selectable_text: page.hasSelectableText,
    }));

    const { error: pagesInsertError } = await supabase
      .from("document_pages")
      .insert(pageRows);

    if (pagesInsertError) {
      await supabase
        .from("documents")
        .delete()
        .eq("id", createdDocument.id)
        .eq("firm_id", profile.firm_id);
      await supabase.storage.from("case-documents").remove([storagePath]);
      return jsonError(
        `Failed to store extracted document pages: ${pagesInsertError.message}`,
        500,
      );
    }

    return NextResponse.json(
      {
        document: createdDocument,
        extraction: {
          pageCount: extraction.pageCount,
          extractionStatus: extraction.extractionStatus,
          requiresOcr: extraction.requiresOcr,
          pagesWithText: extraction.pagesWithText,
          pagesRequiringOcr: extraction.pagesRequiringOcr,
          extractedCharCount: extraction.extractedCharCount,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
