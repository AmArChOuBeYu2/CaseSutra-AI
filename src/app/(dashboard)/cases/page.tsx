import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth";
import { getFirmMembers } from "@/lib/queries/dashboard";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ExistingMemberAssignment } from "@/components/cases/case-form-modal";
import { CasesWorkspace } from "@/components/cases/cases-workspace";
import { PageSkeleton } from "@/components/ui/state-cards";

async function CasesContent({
  searchParams,
}: Pick<PageProps<"/cases">, "searchParams">) {
  const { user, firm } = await getAuthContext();
  const resolved = await searchParams;
  const supabase = await createSupabaseServerClient();

  const [casesRes, membersRes, docsRes, firmMembers] = await Promise.all([
    supabase
      .from("cases")
      .select("*")
      .eq("firm_id", firm.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("case_members")
      .select("case_id, user_id, case_role")
      .eq("firm_id", firm.id),
    supabase.from("documents").select("id, case_id").eq("firm_id", firm.id),
    getFirmMembers(firm.id),
  ]);

  const membersByCase: Record<string, ExistingMemberAssignment[]> = {};
  for (const row of membersRes.data ?? []) {
    if (!membersByCase[row.case_id]) membersByCase[row.case_id] = [];
    membersByCase[row.case_id].push({
      user_id: row.user_id,
      case_role: row.case_role,
    });
  }

  const documentCountByCase: Record<string, number> = {};
  for (const doc of docsRes.data ?? []) {
    documentCountByCase[doc.case_id] =
      (documentCountByCase[doc.case_id] ?? 0) + 1;
  }

  return (
    <CasesWorkspace
      cases={casesRes.data ?? []}
      firmMembers={firmMembers}
      documentCountByCase={documentCountByCase}
      membersByCase={membersByCase}
      currentUserId={user.id}
      initialOpenNew={resolved.new === "1"}
    />
  );
}

export default function CasesPage({ searchParams }: PageProps<"/cases">) {
  return (
    <Suspense fallback={<PageSkeleton rows={6} />}>
      <CasesContent searchParams={searchParams} />
    </Suspense>
  );
}
