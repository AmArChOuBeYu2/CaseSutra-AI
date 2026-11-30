import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CaseRow, DocumentRow, ProfileRow } from "@/lib/types/database";

export async function getFirmSummaryCounts(firmId: string) {
  const supabase = await createSupabaseServerClient();

  const [casesRes, docsRes] = await Promise.all([
    supabase
      .from("cases")
      .select("id, status, next_hearing_date")
      .eq("firm_id", firmId),
    supabase
      .from("documents")
      .select("id, requires_ocr, extraction_status")
      .eq("firm_id", firmId),
  ]);

  const cases = casesRes.data ?? [];
  const docs = docsRes.data ?? [];

  const todayIso = new Date().toISOString().slice(0, 10);
  const activeCases = cases.filter((c) => c.status !== "archived").length;
  const archivedCases = cases.filter((c) => c.status === "archived").length;
  const upcomingHearings = cases.filter(
    (c) =>
      c.status !== "archived" &&
      c.next_hearing_date !== null &&
      c.next_hearing_date >= todayIso,
  ).length;
  const totalDocuments = docs.length;
  const ocrPendingDocuments = docs.filter((d) => d.requires_ocr).length;

  return {
    activeCases,
    archivedCases,
    upcomingHearings,
    totalDocuments,
    ocrPendingDocuments,
  };
}

export async function getFirmMembers(
  firmId: string,
): Promise<Pick<ProfileRow, "id" | "full_name" | "email" | "role" | "bar_council_id">[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, bar_council_id")
    .eq("firm_id", firmId)
    .order("full_name", { ascending: true });

  return data ?? [];
}

export async function getFirmCases(firmId: string): Promise<CaseRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("cases")
    .select("*")
    .eq("firm_id", firmId)
    .order("updated_at", { ascending: false });

  return data ?? [];
}

export async function getFirmDocuments(firmId: string): Promise<DocumentRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("documents")
    .select("*")
    .eq("firm_id", firmId)
    .order("created_at", { ascending: false });

  return data ?? [];
}
