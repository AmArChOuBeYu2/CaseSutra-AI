import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, jsonError, uuidSchema } from "@/lib/api-response";
import { getApiAuthContext } from "@/lib/auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { supabase, profile } = await getApiAuthContext();
    const { id } = await context.params;
    const documentId = uuidSchema.parse(id);
    const isDownload = request.nextUrl.searchParams.get("download") === "1";

    const { data: document, error } = await supabase
      .from("documents")
      .select("id, file_name, storage_bucket, storage_path, mime_type")
      .eq("id", documentId)
      .eq("firm_id", profile.firm_id)
      .maybeSingle();

    if (error) {
      return jsonError(error.message, 400);
    }
    if (!document) {
      return jsonError("Document not found.", 404);
    }

    const { data: blob, error: downloadError } = await supabase.storage
      .from(document.storage_bucket)
      .download(document.storage_path);

    if (downloadError || !blob) {
      return jsonError(
        downloadError?.message ?? "Unable to retrieve PDF from private storage.",
        500,
      );
    }

    const buffer = await blob.arrayBuffer();
    const safeFileName = document.file_name.replace(/"/g, "");
    const disposition = isDownload ? "attachment" : "inline";

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": document.mime_type || "application/pdf",
        "Content-Disposition": `${disposition}; filename="${safeFileName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
