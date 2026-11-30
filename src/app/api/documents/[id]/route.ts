import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, jsonError, uuidSchema } from "@/lib/api-response";
import { getApiAuthContext } from "@/lib/auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { supabase, profile } = await getApiAuthContext();
    const { id } = await context.params;
    const documentId = uuidSchema.parse(id);

    const { data: document, error } = await supabase
      .from("documents")
      .select("*, cases(id, title, case_number, court_name)")
      .eq("id", documentId)
      .eq("firm_id", profile.firm_id)
      .maybeSingle();

    if (error) {
      return jsonError(error.message, 400);
    }
    if (!document) {
      return jsonError("Document not found.", 404);
    }

    const { data: pages, error: pagesError } = await supabase
      .from("document_pages")
      .select("*")
      .eq("document_id", documentId)
      .eq("firm_id", profile.firm_id)
      .order("page_number", { ascending: true });

    if (pagesError) {
      return jsonError(pagesError.message, 400);
    }

    return NextResponse.json({
      document,
      pages: pages ?? [],
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { supabase, profile } = await getApiAuthContext();
    const { id } = await context.params;
    const documentId = uuidSchema.parse(id);

    const { data: document, error: fetchError } = await supabase
      .from("documents")
      .select("id, storage_bucket, storage_path")
      .eq("id", documentId)
      .eq("firm_id", profile.firm_id)
      .maybeSingle();

    if (fetchError) {
      return jsonError(fetchError.message, 400);
    }
    if (!document) {
      return jsonError("Document not found.", 404);
    }

    const { error: storageError } = await supabase.storage
      .from(document.storage_bucket)
      .remove([document.storage_path]);

    if (storageError) {
      return jsonError(
        `Failed to delete file from private storage: ${storageError.message}`,
        500,
      );
    }

    const { error: deleteError } = await supabase
      .from("documents")
      .delete()
      .eq("id", documentId)
      .eq("firm_id", profile.firm_id);

    if (deleteError) {
      return jsonError(deleteError.message, 400);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
