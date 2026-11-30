import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  DocumentsVault,
  type DocumentWithCase,
} from "@/components/documents/documents-vault";
import { PageSkeleton } from "@/components/ui/state-cards";

async function DocumentsContent({
  searchParams,
}: Pick<PageProps<"/documents">, "searchParams">) {
  const { firm } = await getAuthContext();
  const resolved = await searchParams;
  const supabase = await createSupabaseServerClient();

  const [docsRes, casesRes] = await Promise.all([
    supabase
      .from("documents")
      .select("*")
      .eq("firm_id", firm.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("cases")
      .select("id, title, case_number")
      .eq("firm_id", firm.id)
      .order("updated_at", { ascending: false }),
  ]);

  const cases = casesRes.data ?? [];
  const caseLookup = new Map(cases.map((c) => [c.id, c]));

  const documents: DocumentWithCase[] = (docsRes.data ?? []).map((doc) => {
    const parent = caseLookup.get(doc.case_id);
    return {
      ...doc,
      caseTitle: parent?.title ?? "Unknown Case",
      caseNumber: parent?.case_number ?? "—",
    };
  });

  return (
    <DocumentsVault
      documents={documents}
      cases={cases}
      initialOpenUpload={resolved.upload === "1"}
    />
  );
}

export default function DocumentsPage({
  searchParams,
}: PageProps<"/documents">) {
  return (
    <Suspense fallback={<PageSkeleton rows={6} />}>
      <DocumentsContent searchParams={searchParams} />
    </Suspense>
  );
}
