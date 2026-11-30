import Link from "next/link";
import type { ReactNode } from "react";
import { Lock, Scale, ShieldCheck, FileText } from "lucide-react";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-50">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-slate-950 p-10 text-white">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-400/30">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-semibold tracking-tight">
                CaseSutra AI
              </span>
              <p className="text-xs text-slate-400">
                Litigation Intelligence for Indian Law Firms
              </p>
            </div>
          </Link>

          <div className="mt-16 space-y-6">
            <h1 className="text-3xl font-semibold leading-tight tracking-tight">
              Structured litigation case files, grounded in every page.
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Manage active matters across District Courts, High Courts, Tribunals,
              and the Supreme Court with firm-isolated document vaults and
              page-indexed PDF extraction.
            </p>
          </div>

          <div className="mt-10 space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div>
                <p className="text-sm font-medium text-white">
                  Firm-Level RLS Isolation
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Row Level Security and private storage paths isolate every
                  matter and pleading to your chambers.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <FileText className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <p className="text-sm font-medium text-white">
                  Page-Indexed PDF Ingestion
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Preserves exact page numbers for digital pleadings and flags
                  scanned court orders requiring OCR.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Lock className="h-3.5 w-3.5" />
          <span>Protected by Supabase Auth &amp; Private Document Storage</span>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col justify-center px-4 py-12 sm:px-6 lg:col-span-7 lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-amber-400">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900">
                CaseSutra AI
              </p>
              <p className="text-xs text-slate-500">
                Indian Litigation Workspace
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs sm:p-8">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              {title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>

          <div className="mt-6 text-center text-sm text-slate-600">
            {footer}
          </div>
        </div>
      </div>
    </div>
  );
}
