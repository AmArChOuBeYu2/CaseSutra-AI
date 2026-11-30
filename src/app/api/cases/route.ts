import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, jsonError } from "@/lib/api-response";
import { getApiAuthContext } from "@/lib/auth";
import {
  replaceCaseMembers,
  validateFirmMembers,
} from "@/lib/services/cases";
import { caseStatusEnum, createCaseSchema } from "@/lib/validations/cases";

export async function GET(request: NextRequest) {
  try {
    const { supabase, profile } = await getApiAuthContext();
    const { searchParams } = request.nextUrl;
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();

    let query = supabase
      .from("cases")
      .select("*")
      .eq("firm_id", profile.firm_id)
      .order("updated_at", { ascending: false });

    if (status && status !== "all") {
      const parsedStatus = caseStatusEnum.parse(status);
      query = query.eq("status", parsedStatus);
    }

    if (search) {
      const escaped = search.replace(/[,%()]/g, " ").trim();
      if (escaped) {
        query = query.or(
          `title.ilike.%${escaped}%,case_number.ilike.%${escaped}%,cnr_number.ilike.%${escaped}%,court_name.ilike.%${escaped}%,petitioner.ilike.%${escaped}%,respondent.ilike.%${escaped}%`,
        );
      }
    }

    const { data: cases, error } = await query;
    if (error) {
      return jsonError(error.message, 400);
    }

    return NextResponse.json({ cases: cases ?? [] });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user, profile } = await getApiAuthContext();
    const body = await request.json();
    const parsed = createCaseSchema.parse(body);

    const requestedMembers =
      parsed.members && parsed.members.length > 0
        ? parsed.members
        : [{ userId: user.id, caseRole: "lead_counsel" as const }];

    const memberCheck = await validateFirmMembers(
      supabase,
      profile.firm_id,
      requestedMembers,
    );
    if (!memberCheck.ok) {
      return jsonError(memberCheck.error, 400);
    }

    const { data: createdCase, error: insertError } = await supabase
      .from("cases")
      .insert({
        firm_id: profile.firm_id,
        created_by: user.id,
        title: parsed.title,
        case_number: parsed.caseNumber,
        cnr_number: parsed.cnrNumber ?? null,
        court_name: parsed.courtName,
        case_type: parsed.caseType,
        petitioner: parsed.petitioner,
        respondent: parsed.respondent,
        status: parsed.status,
        stage: parsed.stage,
        next_hearing_date: parsed.nextHearingDate ?? null,
        notes: parsed.notes ?? null,
      })
      .select("*")
      .single();

    if (insertError || !createdCase) {
      return jsonError(insertError?.message ?? "Failed to create case.", 400);
    }

    const memberSync = await replaceCaseMembers(
      supabase,
      profile.firm_id,
      createdCase.id,
      memberCheck.members,
    );

    if (memberSync.error) {
      await supabase
        .from("cases")
        .delete()
        .eq("id", createdCase.id)
        .eq("firm_id", profile.firm_id);
      return jsonError(
        `Failed to assign case members: ${memberSync.error}`,
        400,
      );
    }

    return NextResponse.json({ case: createdCase }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
