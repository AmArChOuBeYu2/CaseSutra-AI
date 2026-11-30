import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { FirmRow, ProfileRow } from "@/lib/types/database";

export interface AuthContext {
  user: User;
  profile: ProfileRow;
  firm: FirmRow;
}

export class ApiAuthError extends Error {
  status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.name = "ApiAuthError";
    this.status = status;
  }
}

export function getSafeRedirectPath(
  nextPath: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return fallback;
  }
  return nextPath;
}

export async function getAuthContext(): Promise<AuthContext> {
  await connection();
  if (!isSupabaseConfigured()) {
    redirect("/login?setup=missing");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    redirect("/onboarding");
  }

  const { data: firm, error: firmError } = await supabase
    .from("firms")
    .select("*")
    .eq("id", profile.firm_id)
    .maybeSingle();

  if (firmError || !firm) {
    redirect("/onboarding");
  }

  return { user, profile, firm };
}

export async function getApiAuthContext() {
  if (!isSupabaseConfigured()) {
    throw new ApiAuthError(
      "Supabase environment variables are not configured.",
      503,
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new ApiAuthError("Authentication required.", 401);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    throw new ApiAuthError(
      "Firm profile setup is incomplete. Complete onboarding first.",
      403,
    );
  }

  const { data: firm, error: firmError } = await supabase
    .from("firms")
    .select("*")
    .eq("id", profile.firm_id)
    .maybeSingle();

  if (firmError || !firm) {
    throw new ApiAuthError("Firm record not accessible.", 403);
  }

  return { supabase, user, profile, firm };
}
