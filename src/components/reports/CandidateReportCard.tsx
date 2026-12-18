"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ScoreRadar } from "@/components/reports/ScoreRadar";
import { TranscriptViewer } from "@/components/reports/TranscriptViewer";
import type { HrScreeningReport, ShortlistRecommendation } from "@/types/candidate";

interface CandidateReportCardProps {
  report: HrScreeningReport;
}

const REC_STYLE: Record<ShortlistRecommendation, string> = {
  "Strong Yes": "bg-go/15 text-go",
  Yes: "bg-go/15 text-go",
  Maybe: "bg-ember/15 text-ember-deep",
  No: "bg-ink/10 text-ink",
  "Not Applicable": "bg-fog text-mute",
};

export function CandidateReportCard({ report }: CandidateReportCardProps) {
  const router = useRouter();
  const [resuming, setResuming] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);

  const initials = (report.verifiedProfile.name ?? "HR")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const stackTags = (report.technicalEvaluation.primaryTechStack ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && s !== "N/A");

  async function handleResume() {
    if (!report.sessionId) return;
    setResuming(true);
    setResumeError(null);
    try {
      const res = await fetch(`/api/calls/${report.sessionId}/resume`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = (await res.json()) as { data?: { id: string }; message?: string };
      if (!res.ok || !json.data) {
        throw new Error(json.message ?? "Failed to resume dropped call");
      }
      router.push(`/candidates/${report.candidateId}?sessionId=${json.data.id}`);
    } catch (err) {
      setResumeError(err instanceof Error ? err.message : "Could not resume call");
    } finally {
      setResuming(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header card */}
      <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-full bg-ink text-base font-semibold text-white">
              {initials}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight text-ink">
                  {report.verifiedProfile.name ?? "Unnamed Applicant"}
                </h1>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    REC_STYLE[report.technicalEvaluation.recommendation]
                  }`}
                >
                  {report.technicalEvaluation.recommendation}
                </span>
              </div>
              <p className="mt-1 text-sm text-mute">
                Outcome: <span className="font-medium text-ink">{report.outcome}</span> ·{" "}
                Language:{" "}
                <span className="font-medium text-ink">
                  {report.preferredLanguage ?? "Unknown"}
                </span>{" "}
                · Duration: {report.callDurationSec}s · Hangup: {report.hangupReason}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            {report.outcome === "dropped_mid_call" && report.sessionId && (
              <button
                type="button"
                onClick={handleResume}
                disabled={resuming}
                className="inline-flex h-10 items-center rounded-full bg-ember px-5 text-xs font-medium text-white transition-colors hover:bg-ember-deep disabled:opacity-50"
              >
                {resuming ? "Scheduling..." : "Resume dropped call"}
              </button>
            )}
            <Link
              href={`/candidates/${report.candidateId}`}
              className="inline-flex h-10 items-center rounded-full border border-line px-4 text-xs font-medium text-ink hover:bg-fog"
            >
              Candidate profile
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-xs font-medium text-white hover:bg-ember-deep"
            >
              Print report
            </button>
          </div>
        </div>

        {resumeError && (
          <p className="mt-4 rounded-xl bg-ember/10 px-4 py-2.5 text-xs font-medium text-ember-deep">
            {resumeError}
          </p>
        )}

        {/* Verified profile strip */}
        <dl className="mt-6 grid gap-3 border-t border-line pt-6 sm:grid-cols-5">
          {[
            ["College", report.verifiedProfile.college ?? "Not captured"],
            [
              "Graduation Year",
              report.verifiedProfile.graduationYear
                ? String(report.verifiedProfile.graduationYear)
                : "Not captured",
            ],
            ["City", report.verifiedProfile.city ?? "Not captured"],
            ["Notice Period", report.verifiedProfile.noticePeriod ?? "Not captured"],
            [
              "Callback Window",
              report.callbackTime && report.callbackTime !== "N/A"
                ? report.callbackTime
                : "N/A",
            ],
          ].map(([label, val]) => (
            <div key={label} className="rounded-2xl bg-fog p-3.5">
              <dt className="text-xs text-mute">{label}</dt>
              <dd className="mt-1 text-sm font-medium text-ink">{val}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Evaluation & Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-line bg-white p-6 sm:p-8 lg:col-span-6">
          <h2 className="text-base font-semibold tracking-tight text-ink">
            Rubric Breakdown
          </h2>
          <div className="mt-5">
            <ScoreRadar
              dsaScore={report.technicalEvaluation.dsaScore}
              backendCsScore={report.technicalEvaluation.backendCsScore}
              communicationScore={report.technicalEvaluation.communicationScore}
              overallRating={report.technicalEvaluation.overallRating}
            />
          </div>

          {stackTags.length > 0 && (
            <div className="mt-6 border-t border-line pt-5">
              <p className="text-xs font-medium text-mute">Primary Tech Stack</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {stackTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-fog px-3 py-1 text-xs font-medium text-ink"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-line bg-white p-6 sm:p-8 lg:col-span-6">
          <h2 className="text-base font-semibold tracking-tight text-ink">
            HR Shortlist Summary
          </h2>
          <div className="mt-4 rounded-2xl bg-fog p-4">
            <p className="text-xs font-medium text-mute">Recruiter Notes</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink">
              {report.technicalEvaluation.hrShortlistNotes ??
                "No shortlist note extracted."}
            </p>
          </div>

          <div className="mt-4 rounded-2xl border border-line p-4">
            <p className="text-xs font-medium text-mute">Technical Q&amp;A Digest</p>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink">
              {report.technicalEvaluation.qaSummary ??
                "No technical Q&A summary captured."}
            </p>
          </div>
        </section>
      </div>

      {/* Recording & Transcript */}
      <TranscriptViewer
        transcription={report.transcription}
        recordingUrl={report.recordingUrl}
      />

      {/* Raw extraction reasoning */}
      {report.rawPostCallDetail &&
        Object.keys(report.rawPostCallDetail).length > 0 && (
          <details className="rounded-3xl border border-line bg-fog p-6">
            <summary className="cursor-pointer text-sm font-semibold text-ink">
              Post-Call Extraction Reasoning (CallKaro Krishna)
            </summary>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              {Object.entries(report.rawPostCallDetail).map(([key, entry]) => (
                <div key={key} className="rounded-2xl bg-white p-3.5 ring-1 ring-line">
                  <dt className="text-xs font-medium text-mute">{key}</dt>
                  <dd className="mt-1 text-sm font-medium text-ink">
                    {String(entry.value ?? "—")}
                  </dd>
                  {entry.comment && (
                    <p className="mt-1 text-xs text-mute">{entry.comment}</p>
                  )}
                </div>
              ))}
            </dl>
          </details>
        )}
    </div>
  );
}
