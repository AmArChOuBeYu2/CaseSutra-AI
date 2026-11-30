import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";

async function SignupContent() {
  await connection();
  return <SignupForm supabaseConfigured={isSupabaseConfigured()} />;
}

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your firm workspace"
      subtitle="Provision a dedicated, RLS-isolated litigation workspace for your chambers."
      footer={
        <>
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-indigo-700 hover:text-indigo-600"
          >
            Sign in instead
          </Link>
        </>
      }
    >
      <Suspense
        fallback={
          <div className="h-80 animate-pulse rounded-lg bg-slate-100" />
        }
      >
        <SignupContent />
      </Suspense>
    </AuthShell>
  );
}
