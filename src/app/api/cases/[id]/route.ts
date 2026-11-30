import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, jsonError, uuidSchema } from "@/lib/api-response";
import { getApiAuthContext } from "@/lib/auth";
import {
  replaceCaseMembers,
  validateFirmMembers,
} from "@/lib/services/cases";
import type { CaseStatus, Database } from "@/lib/types/database";
import { updateCaseSchema } from "@/lib/validations/cases";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { supabase, profile } = await getApiAuthContext();
    const { id } = await context.params;
    const caseId = uuidSchema.parse(id);

    const { data: caseRecord, error } = await supabase
      .from("cases")
      .select("*")
      .eq("id", caseId)
      .eq("firm_id", profile.firm_id)
      .maybeSingle();

    if (error) {
      return jsonError(error.message, 400);
    }
    if (!caseRecord) {
      return jsonError("Case not found.", 404);
    }

    const [membersRes, documentsRes] = await Promise.all([
      supabase
        .from("case_members")
        .select("id, user_id, case_role, assigned_at")
        .eq("case_id", caseId)
        .eq("firm_id", profile.firm_id),
      supabase
        .from("documents")
        .select("*")
        .eq("case_id", caseId)
        .eq("firm_id", profile.firm_id)
        .order("created_at", { ascending: false }),
    ]);

    return NextResponse.json({
      case: caseRecord,
      members: membersRes.data ?? [],
      documents: documentsRes.data ?? [],
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { supabase, profile } = await getApiAuthContext();
    const { id } = await context.params;
    const caseId = uuidSchema.parse(id);

    const { data: existing, error: fetchError } = await supabase
      .from("cases")
      .select("*")
      .eq("id", caseId)
      .eq("firm_id", profile.firm_id)
      .maybeSingle();

    if (fetchError) {
      return jsonError(fetchError.message, 400);
    }
    if (!existing) {
      return jsonError("Case not found.", 404);
    }

    const body = await request.json();
    const parsed = updateCaseSchema.parse(body);

    let nextStatus: CaseStatus | undefined = parsed.status;
    if (parsed.archived === true) {
      nextStatus = "archived";
    } else if (parsed.archived === false && existing.status === "archived") {
      nextStatus = parsed.status ?? "active";
    }

    if (parsed.members !== undefined) {
      const memberCheck = await validateFirmMembers(
        supabase,
        profile.firm_id,
        parsed.members,
      );
      if (!memberCheck.ok) {
        return jsonError(memberCheck.error, 400);
      }

      const memberSync = await replaceCaseMembers(
        supabase,
        profile.firm_id,
        caseId,
        memberCheck.members,
      );
      if (memberSync.error) {
        return jsonError(memberSync.error, 400);
      }
    }

    const updatePayload: Database["public"]["Tables"]["cases"]["Update"] = {};
    if (parsed.title !== undefined) updatePayload.title = parsed.title;
    if (parsed.caseNumber !== undefined)
      updatePayload.case_number = parsed.caseNumber;
    if (parsed.cnrNumber !== undefined)
      updatePayload.cnr_number = parsed.cnrNumber;
    if (parsed.courtName !== undefined)
      updatePayload.court_name = parsed.courtName;
    if (parsed.caseType !== undefined) updatePayload.case_type = parsed.caseType;
    if (parsed.petitioner !== undefined)
      updatePayload.petitioner = parsed.petitioner;
    if (parsed.respondent !== undefined)
      updatePayload.respondent = parsed.respondent;
    if (nextStatus !== undefined) updatePayload.status = nextStatus;
    if (parsed.stage !== undefined) updatePayload.stage = parsed.stage;
    if (parsed.nextHearingDate !== undefined)
      updatePayload.next_hearing_date = parsed.nextHearingDate;
    if (parsed.notes !== undefined) updatePayload.notes = parsed.notes;

    let updatedCase = existing;
    if (Object.keys(updatePayload).length > 0) {
      const { data, error: updateError } = await supabase
        .from("cases")
        .update(updatePayload)
        .eq("id", caseId)
        .eq("firm_id", profile.firm_id)
        .select("*")
        .single();

      if (updateError || !data) {
        return jsonError(updateError?.message ?? "Failed to update case.", 400);
      }
      updatedCase = data;
    }

    return NextResponse.json({ case: updatedCase });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { supabase, profile } = await getApiAuthContext();
    const { id } = await context.params;
    const caseId = uuidSchema.parse(id);

    const { data: existing, error: fetchError } = await supabase
      .from("cases")
      .select("id")
      .eq("id", caseId)
      .eq("firm_id", profile.firm_id)
      .maybeSingle();

    if (fetchError) {
      return jsonError(fetchError.message, 400);
    }
    if (!existing) {
      return jsonError("Case not found.", 404);
    }

    const { data: caseDocs } = await supabase
      .from("documents")
      .select("storage_bucket, storage_path")
      .eq("case_id", caseId)
      .eq("firm_id", profile.firm_id);

    if (caseDocs && caseDocs.length > 0) {
      const paths = caseDocs.map((doc) => doc.storage_path);
      const { error: storageError } = await supabase.storage
        .from("case-documents")
        .remove(paths);
      if (storageError) {
        return jsonError(
          `Failed to clean up case documents from storage: ${storageError.message}`,
          500,
        );
      }
    }

    const { error: deleteError } = await supabase
      .from("cases")
      .delete()
      .eq("id", caseId)
      .eq("firm_id", profile.firm_id);

    if (deleteError) {
      return jsonError(deleteError.message, 400);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
