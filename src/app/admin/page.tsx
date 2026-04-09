import Link from "next/link";
import { getAdminDashboard } from "@/lib/admin";
import { formatDate } from "@/lib/time";

export default function AdminPage() {
  const dashboard = getAdminDashboard();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <section className="card-shadow rounded-[2rem] border border-line bg-paper p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-deep">
              Internal accuracy console
            </p>
            <h1 className="mt-2 font-serif text-4xl text-foreground">Source registry and eval status</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-soft">
              This admin page shows the allowed source families, freshness posture, and seeded golden
              evaluation status for the demo knowledge pipeline.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-full border border-line px-4 py-2 text-sm font-semibold transition hover:border-teal hover:text-teal"
          >
            Back to copilot
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        <AdminMetric label="Sources" value={String(dashboard.sourceCount)} />
        <AdminMetric label="Pages" value={String(dashboard.pageCount)} />
        <AdminMetric label="Volatile pages" value={String(dashboard.volatilePageCount)} />
        <AdminMetric label="Latest verification" value={formatDate(dashboard.latestVerificationAt)} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="card-shadow rounded-[1.75rem] border border-line bg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-deep">
            Allowed source families
          </p>
          <div className="mt-5 space-y-4">
            {dashboard.sources.map((source) => (
              <article key={source.id} className="rounded-[1.25rem] border border-line bg-white/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">{source.family}</h2>
                    <p className="mt-1 text-sm text-ink-soft">{source.domain}</p>
                  </div>
                  <span className="rounded-full border border-line bg-paper px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-teal-deep">
                    {source.volatility}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-ink-soft">
                  Allowed uses: {source.allowedAnswerUses.join(", ")}
                </p>
              </article>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <section className="card-shadow rounded-[1.75rem] border border-line bg-card p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-deep">
              Page freshness
            </p>
            <div className="mt-5 space-y-3">
              {dashboard.pages.map((page) => (
                <div key={page.id} className="rounded-[1.25rem] border border-line bg-white/80 px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-foreground">{page.title}</p>
                    <span className="rounded-full border border-line px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
                      {page.volatility}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">
                    Last verified {formatDate(page.lastVerifiedAt)} • SLA {page.freshnessSlaHours}h
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="card-shadow rounded-[1.75rem] border border-line bg-card p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-deep">
              Golden eval
            </p>
            <p className="mt-3 font-serif text-3xl text-foreground">
              {dashboard.latestEval.passed}/{dashboard.latestEval.passed + dashboard.latestEval.failed} passing
            </p>
            <div className="mt-5 space-y-3">
              {dashboard.latestEval.results.map((result) => (
                <div key={result.caseId} className="rounded-[1.2rem] border border-line bg-white/80 px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-foreground">{result.caseId}</p>
                    <span className="rounded-full border border-line px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-deep">
                      {result.passed ? "pass" : "fail"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">
                    Expected {result.expectedStatus.replace("_", " ")} • Actual{" "}
                    {result.actualStatus.replace("_", " ")}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}

function AdminMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="card-shadow rounded-[1.4rem] border border-line bg-card px-5 py-4">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-ink-soft">{label}</p>
      <p className="mt-2 font-serif text-2xl text-foreground">{value}</p>
    </div>
  );
}
