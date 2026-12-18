"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Footer } from "@/components/landing/Footer";
import { CandidateReportCard } from "@/components/reports/CandidateReportCard";
import type { HrScreeningReport } from "@/types/candidate";

export default function ReportDetailPage() {
  const params = useParams<{ callSid: string }>();
  const callSid = params.callSid;

  const [report, setReport] = useState<HrScreeningReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/reports/${callSid}`)
      .then((res) => res.json())
      .then((json: { data?: HrScreeningReport; message?: string }) => {
        if (!json.data) {
          throw new Error(json.message ?? "Report not found");
        }
        setReport(json.data);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load report");
      })
      .finally(() => setLoading(false));
  }, [callSid]);

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />

      <main className="mx-auto max-w-[1400px] px-5 py-10 sm:px-8 sm:py-14">
        <div className="mb-6 print:hidden">
          <Link
            href="/reports"
            className="text-xs font-medium text-mute hover:text-ink"
          >
            ← Back to all reports
          </Link>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-line bg-fog p-10 text-sm text-mute">
            Loading candidate screening report...
          </div>
        ) : error || !report ? (
          <div className="rounded-3xl border border-line bg-ember/10 p-8 text-sm font-medium text-ember-deep">
            {error ?? "Report not found"}
          </div>
        ) : (
          <CandidateReportCard report={report} />
        )}
      </main>

      <Footer />
    </div>
  );
}
