import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getSafeRedirectPath } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

async function LoginContent({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  await connection();
  const resolved = await searchParams;
  const nextParam = typeof resolved.next === "string" ? resolved.next : null;
  const errorParam = typeof resolved.error === "string" ? resolved.error : null;

  const initialError =
    errorParam === "auth_callback_failed"
      ? "Email confirmation link could not be verified. Please sign in or request a new link."
      : undefined;

  return (
    <LoginForm
      supabaseConfigured={isSupabaseConfigured()}
      nextPath={getSafeRedirectPath(nextParam, "/dashboard")}
      initialError={initialError}
    />
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthShell
      title="Sign in to CaseSutra AI"
      subtitle="Access your firm’s cases, court dates, and private document vault."
      footer={
        <>
          New chambers on CaseSutra AI?{" "}
          <Link
            href="/signup"
            className="font-semibold text-indigo-700 hover:text-indigo-600"
          >
            Create firm workspace
          </Link>
        </>
      }
    >
      <Suspense
        fallback={
          <div className="h-56 animate-pulse rounded-lg bg-slate-100" />
        }
      >
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
