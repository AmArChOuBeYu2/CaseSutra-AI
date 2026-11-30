import Link from "next/link";
import { Suspense } from "react";
import { CalendarClock, Plus } from "lucide-react";
import { getAuthContext } from "@/lib/auth";
import { getFirmCases } from "@/lib/queries/dashboard";
import { formatIndianDate } from "@/lib/utils";
import { EmptyState, PageSkeleton } from "@/components/ui/state-cards";
import { CaseStageBadge, CaseStatusBadge } from "@/components/ui/status-badge";

async function HearingsContent() {
  const { firm } = await getAuthContext();
  const allCases = await getFirmCases(firm.id);
  const openCases = allCases.filter((c) => c.status !== "archived");

  const todayIso = new Date().toISOString().slice(0, 10);
  const scheduled = openCases
    .filter((c) => c.next_hearing_date !== null)
    .sort((a, b) =>
      (a.next_hearing_date ?? "").localeCompare(b.next_hearing_date ?? ""),
    );
  const unscheduled = openCases.filter((c) => c.next_hearing_date === null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Hearings Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upcoming and past hearing dates across active matters in{" "}
            <strong>{firm.name}</strong>.
          </p>
        </div>

        <Link
          href="/cases?new=1"
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          New Case
        </Link>
      </div>

      {openCases.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-6 w-6" />}
          title="No active cases scheduled"
          description="Create a case and set a next hearing date to track upcoming court appearances."
          action={
            <Link
              href="/cases?new=1"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
            >
              Create Case
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Scheduled Dates ({scheduled.length})
              </h2>
            </div>

            {scheduled.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                No active matters have a next hearing date set yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {scheduled.map((item) => {
                  const isPast = (item.next_hearing_date ?? "") < todayIso;
                  return (
                    <Link
                      key={item.id}
                      href={`/cases/${item.id}`}
                      className="flex flex-col gap-2 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          <span className="font-mono">{item.case_number}</span>{" "}
                          • {item.court_name}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <CaseStatusBadge status={item.status} />
                          <CaseStageBadge stage={item.stage} />
                        </div>
                      </div>
                      <div className="shrink-0 text-left sm:text-right">
                        <span
                          className={`inline-flex rounded-md px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                            isPast
                              ? "bg-rose-50 text-rose-700 ring-rose-600/20"
                              : "bg-amber-50 text-amber-900 ring-amber-600/20"
                          }`}
                        >
                          {formatIndianDate(item.next_hearing_date)}
                        </span>
                        {isPast ? (
                          <p className="mt-1 text-[11px] text-rose-600">
                            Date elapsed — update next date
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className="lg:col-span-4 rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Awaiting Next Date ({unscheduled.length})
              </h2>
            </div>

            {unscheduled.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                All active matters have a hearing date assigned.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {unscheduled.map((item) => (
                  <Link
                    key={item.id}
                    href={`/cases/${item.id}`}
                    className="block px-5 py-3.5 hover:bg-slate-50"
                  >
                    <p className="truncate text-sm font-medium text-slate-900">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {item.case_number} • {item.court_name}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default function HearingsPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={5} />}>
      <HearingsContent />
    </Suspense>
  );
}
