import { notFound } from "next/navigation";
import { Suspense } from "react";
import { uuidSchema } from "@/lib/api-response";
import { getAuthContext } from "@/lib/auth";
import { getFirmMembers } from "@/lib/queries/dashboard";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CaseDetailClient } from "@/components/cases/case-detail-client";
import { PageSkeleton } from "@/components/ui/state-cards";

async function CaseDetailContent({
  params,
}: Pick<PageProps<"/cases/[id]">, "params">) {
  const { user, firm } = await getAuthContext();
  const { id } = await params;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    notFound();
  }

  const supabase = await createSupabaseServerClient();
  const [caseRes, membersRes, docsRes, firmMembers] = await Promise.all([
    supabase
      .from("cases")
      .select("*")
      .eq("id", parsedId.data)
      .eq("firm_id", firm.id)
      .maybeSingle(),
    supabase
      .from("case_members")
      .select("user_id, case_role")
      .eq("case_id", parsedId.data)
      .eq("firm_id", firm.id),
    supabase
      .from("documents")
      .select("*")
      .eq("case_id", parsedId.data)
      .eq("firm_id", firm.id)
      .order("created_at", { ascending: false }),
    getFirmMembers(firm.id),
  ]);

  if (!caseRes.data) {
    notFound();
  }

  return (
    <CaseDetailClient
      caseRecord={caseRes.data}
      members={membersRes.data ?? []}
      firmMembers={firmMembers}
      documents={docsRes.data ?? []}
      currentUserId={user.id}
    />
  );
}

export default function CaseDetailPage({ params }: PageProps<"/cases/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={5} />}>
      <CaseDetailContent params={params} />
    </Suspense>
  );
}
