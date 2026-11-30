import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AuthShell } from "@/components/auth/auth-shell";
import { OnboardingForm } from "@/components/auth/onboarding-form";

async function OnboardingContent() {
  await connection();
  if (!isSupabaseConfigured()) {
    redirect("/login?setup=missing");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (existingProfile) {
    redirect("/dashboard");
  }

  const metadataName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : user.email?.split("@")[0] ?? "";

  return <OnboardingForm defaultFullName={metadataName} />;
}

export default function OnboardingPage() {
  return (
    <AuthShell
      title="Complete your chambers setup"
      subtitle="Link your advocate profile to a firm workspace before accessing cases."
      footer="Each firm workspace is strictly isolated via Supabase Row Level Security."
    >
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-lg bg-slate-100" />
        }
      >
        <OnboardingContent />
      </Suspense>
    </AuthShell>
  );
}
