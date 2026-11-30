import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CaseMemberRole, Database } from "@/lib/types/database";

export interface MemberAssignmentInput {
  userId: string;
  caseRole: CaseMemberRole;
}

export function deduplicateMemberAssignments(
  members: MemberAssignmentInput[],
): MemberAssignmentInput[] {
  const seen = new Map<string, CaseMemberRole>();
  for (const member of members) {
    seen.set(member.userId, member.caseRole);
  }
  return Array.from(seen.entries()).map(([userId, caseRole]) => ({
    userId,
    caseRole,
  }));
}

export async function validateFirmMembers(
  supabase: SupabaseClient<Database>,
  firmId: string,
  members: MemberAssignmentInput[],
): Promise<{ ok: true; members: MemberAssignmentInput[] } | { ok: false; error: string }> {
  const uniqueMembers = deduplicateMemberAssignments(members);
  if (uniqueMembers.length === 0) {
    return { ok: true, members: [] };
  }

  const userIds = uniqueMembers.map((item) => item.userId);
  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("firm_id", firmId)
    .in("id", userIds);

  if (error) {
    return { ok: false, error: error.message };
  }

  const validIds = new Set((profiles ?? []).map((row) => row.id));
  const invalidId = userIds.find((id) => !validIds.has(id));
  if (invalidId) {
    return {
      ok: false,
      error: "One or more selected members do not belong to your firm.",
    };
  }

  return { ok: true, members: uniqueMembers };
}

export async function replaceCaseMembers(
  supabase: SupabaseClient<Database>,
  firmId: string,
  caseId: string,
  members: MemberAssignmentInput[],
): Promise<{ error: string | null }> {
  const { error: deleteError } = await supabase
    .from("case_members")
    .delete()
    .eq("case_id", caseId)
    .eq("firm_id", firmId);

  if (deleteError) {
    return { error: deleteError.message };
  }

  if (members.length === 0) {
    return { error: null };
  }

  const rows = members.map((member) => ({
    firm_id: firmId,
    case_id: caseId,
    user_id: member.userId,
    case_role: member.caseRole,
  }));

  const { error: insertError } = await supabase.from("case_members").insert(rows);
  if (insertError) {
    return { error: insertError.message };
  }

  return { error: null };
}
