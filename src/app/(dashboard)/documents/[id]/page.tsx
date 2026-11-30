import { notFound } from "next/navigation";
import { Suspense } from "react";
import { uuidSchema } from "@/lib/api-response";
import { getAuthContext } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DocumentViewer } from "@/components/documents/document-viewer";
import { PageSkeleton } from "@/components/ui/state-cards";

async function DocumentDetailContent({
  params,
}: Pick<PageProps<"/documents/[id]">, "params">) {
  const { firm } = await getAuthContext();
  const { id } = await params;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    notFound();
  }

  const supabase = await createSupabaseServerClient();
  const { data: document } = await supabase
    .from("documents")
    .select("*")
    .eq("id", parsedId.data)
    .eq("firm_id", firm.id)
    .maybeSingle();

  if (!document) {
    notFound();
  }

  const [caseRes, pagesRes] = await Promise.all([
    supabase
      .from("cases")
      .select("id, title, case_number, court_name")
      .eq("id", document.case_id)
      .eq("firm_id", firm.id)
      .maybeSingle(),
    supabase
      .from("document_pages")
      .select("*")
      .eq("document_id", document.id)
      .eq("firm_id", firm.id)
      .order("page_number", { ascending: true }),
  ]);

  return (
    <DocumentViewer
      document={document}
      caseInfo={caseRes.data}
      pages={pagesRes.data ?? []}
    />
  );
}

export default function DocumentDetailPage({
  params,
}: PageProps<"/documents/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={6} />}>
      <DocumentDetailContent params={params} />
    </Suspense>
  );
}
