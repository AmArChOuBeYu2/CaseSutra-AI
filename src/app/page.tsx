import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, Briefcase, FileSearch, Scale, ShieldCheck } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function HomeSessionRedirect() {
  await connection();
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }
  return null;
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      <Suspense fallback={null}>
        <HomeSessionRedirect />
      </Suspense>

      <header className="border-b border-slate-800/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400 ring-1 ring-amber-400/30">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight">CaseSutra AI</p>
              <p className="text-[11px] text-slate-400">Indian Litigation OS</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
            >
              Create Firm Workspace
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex flex-1 max-w-6xl flex-col justify-center px-4 py-16 sm:px-6">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
            Phase 1 Foundation — Case &amp; Document Vault
          </span>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
            Litigation case intelligence built for Indian chambers.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            Organize matters with CNR numbers, court stages, and hearing dates,
            store pleadings privately per firm, and extract page-indexed text
            from digital PDFs with explicit scanned-document OCR flagging.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-slate-100"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-5 py-3 text-sm font-medium text-slate-200 hover:bg-white/5"
            >
              Advocate Sign In
            </Link>
          </div>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <Briefcase className="h-5 w-5 text-amber-400" />
            <h2 className="mt-3 text-sm font-semibold">Case &amp; Hearing Tracking</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Track Case/CNR numbers, forums, petitioner vs respondent, stages,
              hearing dates, and team assignments.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <FileSearch className="h-5 w-5 text-emerald-400" />
            <h2 className="mt-3 text-sm font-semibold">Page-Indexed PDF Vault</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Extracts selectable text page-by-page into Postgres and marks
              scanned/image-only PDFs as requiring OCR.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <ShieldCheck className="h-5 w-5 text-sky-400" />
            <h2 className="mt-3 text-sm font-semibold">Firm-Level RLS Security</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Enforces firm-level Postgres Row Level Security and private
              Storage bucket authorization across all routes.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
