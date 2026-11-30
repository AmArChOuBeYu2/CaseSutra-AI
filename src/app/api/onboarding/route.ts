import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, jsonError } from "@/lib/api-response";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { onboardingSchema } from "@/lib/validations/auth";

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return jsonError("Supabase environment variables are not configured.", 503);
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return jsonError("Authentication required.", 401);
    }

    const body = await request.json();
    const parsed = onboardingSchema.parse(body);

    const { data: profile, error: rpcError } = await supabase.rpc(
      "bootstrap_firm_profile",
      {
        p_firm_name: parsed.firmName,
        p_full_name: parsed.fullName,
        p_bar_council_id: parsed.barCouncilId || null,
      },
    );

    if (rpcError) {
      return jsonError(rpcError.message, 400);
    }

    return NextResponse.json({ profile }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
