"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Footer } from "@/components/landing/Footer";
import type { CallOutcome, HrScreeningReport, ShortlistRecommendation } from "@/types/candidate";

const REC_STYLE: Record<ShortlistRecommendation, string> = {
  "Strong Yes": "bg-go/15 text-go",
  Yes: "bg-go/15 text-go",
  Maybe: "bg-ember/15 text-ember-deep",
  No: "bg-ink/10 text-ink",
  "Not Applicable": "bg-fog text-mute",
};

export default function ReportsPage() {
  const [reports, setReports] = useState<HrScreeningReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [recFilter, setRecFilter] = useState<"ALL" | ShortlistRecommendation>("ALL");
  const [outcomeFilter, setOutcomeFilter] = useState<"ALL" | CallOutcome>("ALL");

  useEffect(() => {
    fetch("/api/reports")
      .then((res) => res.json())
      .then((json: { data?: HrScreeningReport[] }) => {
        setReports(json.data ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (recFilter !== "ALL" && r.technicalEvaluation.recommendation !== recFilter) {
        return false;
      }
      if (outcomeFilter !== "ALL" && r.outcome !== outcomeFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        r.verifiedProfile.name,
        r.verifiedProfile.city,
        r.verifiedProfile.college,
        r.technicalEvaluation.primaryTechStack,
        r.technicalEvaluation.hrShortlistNotes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [reports, search, recFilter, outcomeFilter]);

  const stats = useMemo(() => {
    const completed = reports.filter((r) => r.outcome === "completed_screening").length;
    const shortlistReady = reports.filter((r) =>
      ["Strong Yes", "Yes"].includes(r.technicalEvaluation.recommendation)
    ).length;
    const dropped = reports.filter((r) => r.outcome === "dropped_mid_call").length;
    return { total: reports.length, completed, shortlistReady, dropped };
  }, [reports]);

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />

      <main className="mx-auto max-w-[1400px] px-5 py-10 sm:px-8 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-8">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              HR Screening Reports
            </h1>
            <p className="mt-2 max-w-xl text-sm text-mute sm:text-base">
              Shortlist SDE candidates directly from structured post-call scores, verified basics, and Q&amp;A digests.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/api/reports/export"
              download
              className="inline-flex h-11 items-center rounded-full border border-line bg-white px-5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              Download CSV
            </a>
            <Link
              href="/candidates"
              className="inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-medium text-white transition-colors hover:bg-ember-deep"
            >
              Start screening
            </Link>
          </div>
        </div>

        {/* Summary KPIs */}
        <dl className="mt-8 grid gap-4 sm:grid-cols-4">
          {[
            ["Total Calls Logged", stats.total],
            ["Completed Screenings", stats.completed],
            ["Shortlist Ready (Yes / Strong Yes)", stats.shortlistReady],
            ["Dropped (Resumable)", stats.dropped],
          ].map(([label, val]) => (
            <div key={String(label)} className="rounded-3xl bg-fog p-5">
              <dt className="text-xs text-mute">{label}</dt>
              <dd className="mt-2 text-3xl font-semibold tabular-nums text-ink">
                {val}
              </dd>
            </div>
          ))}
        </dl>

        {/* Filters */}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidate, city, college, or stack..."
            className="h-10 min-w-[240px] flex-1 rounded-full border border-line bg-white px-4 text-sm text-ink placeholder:text-mute/70 focus:border-ink focus:outline-none"
          />

          <select
            aria-label="Filter by recommendation"
            value={recFilter}
            onChange={(e) =>
              setRecFilter(e.target.value as "ALL" | ShortlistRecommendation)
            }
            className="h-10 rounded-full border border-line bg-fog px-4 text-xs font-medium text-ink focus:border-ink focus:outline-none"
          >
            <option value="ALL">All recommendations</option>
            <option value="Strong Yes">Strong Yes</option>
            <option value="Yes">Yes</option>
            <option value="Maybe">Maybe</option>
            <option value="No">No</option>
            <option value="Not Applicable">Not Applicable</option>
          </select>

          <select
            aria-label="Filter by call outcome"
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value as "ALL" | CallOutcome)}
            className="h-10 rounded-full border border-line bg-fog px-4 text-xs font-medium text-ink focus:border-ink focus:outline-none"
          >
            <option value="ALL">All outcomes</option>
            <option value="completed_screening">Completed screening</option>
            <option value="busy_callback_requested">Busy / Callback</option>
            <option value="wrong_number">Wrong number</option>
            <option value="not_interested">Not interested</option>
            <option value="dropped_mid_call">Dropped mid-call</option>
          </select>
        </div>

        {/* Report list */}
        {loading ? (
          <div className="mt-8 rounded-3xl border border-line bg-fog p-10 text-sm text-mute">
            Loading screening reports...
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-line bg-fog/60 p-12 text-center">
            <p className="text-sm font-medium text-ink">No matching reports yet</p>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-mute">
              Run a phone screening via CallKaro webhooks (<code className="rounded bg-white px-1 py-0.5">/api/webhooks/callkaro</code>), finish a Live Web Interview, or trigger the Local Webhook Simulator from any candidate&apos;s workspace.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-fog text-xs text-mute">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Applicant</th>
                    <th className="px-5 py-3.5 font-medium">Outcome</th>
                    <th className="px-5 py-3.5 font-medium">Language</th>
                    <th className="px-5 py-3.5 font-medium">Rating</th>
                    <th className="px-5 py-3.5 font-medium">Recommendation</th>
                    <th className="px-5 py-3.5 font-medium">Notes</th>
                    <th className="px-5 py-3.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((r) => (
                    <tr key={r.id} className="hover:bg-fog/40">
                      <td className="px-5 py-4">
                        <p className="font-medium text-ink">
                          {r.verifiedProfile.name ?? "Unnamed"}
                        </p>
                        <p className="text-xs text-mute">
                          {[r.verifiedProfile.college, r.verifiedProfile.city]
                            .filter(Boolean)
                            .join(" · ") || `${r.callDurationSec}s call`}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs text-ink">{r.outcome}</td>
                      <td className="px-5 py-4 text-xs text-mute">
                        {r.preferredLanguage ?? "—"}
                      </td>
                      <td className="px-5 py-4 font-semibold tabular-nums text-ink">
                        {r.technicalEvaluation.overallRating}/10
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                            REC_STYLE[r.technicalEvaluation.recommendation]
                          }`}
                        >
                          {r.technicalEvaluation.recommendation}
                        </span>
                      </td>
                      <td className="max-w-xs px-5 py-4 text-xs text-mute">
                        <p className="line-clamp-2">
                          {r.technicalEvaluation.hrShortlistNotes ?? "—"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/reports/${r.callSid}`}
                          className="inline-flex h-8 items-center rounded-full bg-ink px-3.5 text-xs font-medium text-white hover:bg-ember-deep"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
