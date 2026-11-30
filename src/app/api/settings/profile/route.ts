import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, jsonError } from "@/lib/api-response";
import { getApiAuthContext } from "@/lib/auth";
import { updateProfileSettingsSchema } from "@/lib/validations/auth";

export async function PATCH(request: NextRequest) {
  try {
    const { supabase, user, profile, firm } = await getApiAuthContext();
    const body = await request.json();
    const parsed = updateProfileSettingsSchema.parse(body);

    const { data: updatedProfile, error: profileError } = await supabase
      .from("profiles")
      .update({
        full_name: parsed.fullName,
        bar_council_id: parsed.barCouncilId || null,
      })
      .eq("id", user.id)
      .eq("firm_id", profile.firm_id)
      .select("*")
      .single();

    if (profileError) {
      return jsonError(profileError.message, 400);
    }

    let updatedFirm = firm;
    if (parsed.firmName && parsed.firmName !== firm.name) {
      if (profile.role !== "partner" && profile.role !== "admin") {
        return jsonError(
          "Only Partners or Firm Admins can rename the firm workspace.",
          403,
        );
      }

      const { data: firmData, error: firmError } = await supabase
        .from("firms")
        .update({ name: parsed.firmName })
        .eq("id", firm.id)
        .select("*")
        .single();

      if (firmError) {
        return jsonError(firmError.message, 400);
      }
      updatedFirm = firmData;
    }

    return NextResponse.json({
      profile: updatedProfile,
      firm: updatedFirm,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
