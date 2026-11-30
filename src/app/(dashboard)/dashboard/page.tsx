import Link from "next/link";
import { Suspense } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CalendarClock,
  FileText,
  FolderArchive,
  Plus,
} from "lucide-react";
import { getAuthContext } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatBytes, formatDateTime, formatIndianDate } from "@/lib/utils";
import {
  EmptyState,
  PageSkeleton,
  StatCard,
} from "@/components/ui/state-cards";
import {
  CaseStageBadge,
  CaseStatusBadge,
  ExtractionStatusBadge,
} from "@/components/ui/status-badge";

async function DashboardOverviewContent() {
  const { profile, firm } = await getAuthContext();
  const supabase = await createSupabaseServerClient();

  const [casesRes, docsRes] = await Promise.all([
    supabase
      .from("cases")
      .select("*")
      .eq("firm_id", firm.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("documents")
      .select("*")
      .eq("firm_id", firm.id)
      .order("created_at", { ascending: false }),
  ]);

  const cases = casesRes.data ?? [];
  const documents = docsRes.data ?? [];
  const todayIso = new Date().toISOString().slice(0, 10);

  const activeCases = cases.filter((c) => c.status !== "archived");
  const archivedCases = cases.filter((c) => c.status === "archived");
  const upcomingHearings = activeCases
    .filter((c) => c.next_hearing_date && c.next_hearing_date >= todayIso)
    .sort((a, b) =>
      (a.next_hearing_date ?? "").localeCompare(b.next_hearing_date ?? ""),
    );
  const ocrDocs = documents.filter((d) => d.requires_ocr);

  const caseLookup = new Map(cases.map((c) => [c.id, c]));

  const recentActivity = [
    ...cases.slice(0, 5).map((c) => ({
      id: `case-${c.id}`,
      timestamp: c.updated_at,
      title: c.title,
      subtitle: `${c.case_number} • ${c.court_name}`,
      kind: "Case" as const,
      href: `/cases/${c.id}`,
    })),
    ...documents.slice(0, 5).map((d) => {
      const parent = caseLookup.get(d.case_id);
      return {
        id: `doc-${d.id}`,
        timestamp: d.created_at,
        title: d.title,
        subtitle: parent
          ? `${parent.case_number} • ${d.page_count} page(s)`
          : `${d.page_count} page(s)`,
        kind: d.requires_ocr ? ("OCR Flagged PDF" as const) : ("PDF" as const),
        href: `/documents/${d.id}`,
      };
    }),
  ]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Welcome back, {profile.full_name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Litigation docket, document ingestion status, and upcoming hearings
            for <strong>{firm.name}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/cases?new=1"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            New Case
          </Link>
          <Link
            href="/documents?upload=1"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Upload PDF
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active Cases"
          value={activeCases.length}
          hint={`${archivedCases.length} archived matter(s)`}
          icon={<Briefcase className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          label="Upcoming Hearings"
          value={upcomingHearings.length}
          hint="Scheduled on or after today"
          icon={<CalendarClock className="h-5 w-5" />}
          tone="warning"
        />
        <StatCard
          label="Case Documents"
          value={documents.length}
          hint="Stored in private firm vault"
          icon={<FileText className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="PDFs Requiring OCR"
          value={ocrDocs.length}
          hint="Scanned / zero-text pages detected"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone={ocrDocs.length > 0 ? "warning" : "default"}
        />
      </div>

      {/* Main Content Split */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Matters & Hearings */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Litigation Matters
              </h2>
              <Link
                href="/cases"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-600"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {activeCases.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<FolderArchive className="h-6 w-6" />}
                  title="No active matters yet"
                  description="Create your first litigation case to track hearings and attach pleadings."
                  action={
                    <Link
                      href="/cases?new=1"
                      className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
                    >
                      Create Case
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeCases.slice(0, 5).map((item) => (
                  <Link
                    key={item.id}
                    href={`/cases/${item.id}`}
                    className="flex flex-col gap-2 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        <span className="font-mono">{item.case_number}</span> •{" "}
                        {item.court_name}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <CaseStatusBadge status={item.status} />
                      <CaseStageBadge stage={item.stage} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Documents
              </h2>
              <Link
                href="/documents"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-600"
              >
                Document vault
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {documents.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                No case PDFs uploaded yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {documents.slice(0, 5).map((doc) => (
                  <Link
                    key={doc.id}
                    href={`/documents/${doc.id}`}
                    className="flex flex-col gap-2 px-5 py-3.5 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {doc.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {doc.page_count} page(s) •{" "}
                        {formatBytes(doc.file_size_bytes)}
                      </p>
                    </div>
                    <ExtractionStatusBadge status={doc.extraction_status} />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Upcoming Hearings & Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Upcoming Hearings
              </h2>
              <Link
                href="/hearings"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-600"
              >
                All hearings
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {upcomingHearings.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                No upcoming hearing dates scheduled on active matters.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingHearings.slice(0, 5).map((item) => (
                  <Link
                    key={item.id}
                    href={`/cases/${item.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {item.case_number} • {item.court_name}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-600/20">
                      {formatIndianDate(item.next_hearing_date)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Activity
              </h2>
            </div>

            {recentActivity.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                Activity appears here as you create cases and upload PDFs.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentActivity.map((event) => (
                  <li key={event.id}>
                    <Link
                      href={event.href}
                      className="block px-5 py-3.5 hover:bg-slate-50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                          {event.kind}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(event.timestamp)}
                        </span>
                      </div>
                      <p className="mt-1.5 truncate text-sm font-medium text-slate-900">
                        {event.title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {event.subtitle}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={5} />}>
      <DashboardOverviewContent />
    </Suspense>
  );
}
