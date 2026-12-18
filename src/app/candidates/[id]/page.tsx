"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { AppHeader } from "@/components/AppHeader";
import { LiveCallPanel } from "@/components/candidates/LiveCallPanel";
import { WebInterviewRoom } from "@/components/candidates/WebInterviewRoom";
import { Footer } from "@/components/landing/Footer";
import type { CallSession, CandidateProfile, HrScreeningReport } from "@/types/candidate";

function CandidateDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const candidateId = params.id;
  const sessionIdParam = searchParams.get("sessionId") ?? undefined;

  const [candidate, setCandidate] = useState<CandidateProfile | null>(null);
  const [sessions, setSessions] = useState<CallSession[]>([]);
  const [reports, setReports] = useState<HrScreeningReport[]>([]);
  const [integrations, setIntegrations] = useState<{
    callkaroOutboundConfigured: boolean;
    callkaroLlmConfigured: boolean;
    webhookSecretConfigured: boolean;
  }>({
    callkaroOutboundConfigured: true,
    callkaroLlmConfigured: true,
    webhookSecretConfigured: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [college, setCollege] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [city, setCity] = useState("");
  const [noticePeriod, setNoticePeriod] = useState("");
  const [resumeSummary, setResumeSummary] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(`/api/candidates/${candidateId}`).then((r) => r.json()),
      fetch(`/api/calls?candidateId=${candidateId}`).then((r) => r.json()),
      fetch("/api/reports").then((r) => r.json()),
      fetch("/api/health").then((r) => r.json()),
    ])
      .then(
        ([candRes, sessRes, repRes, healthRes]: [
          { data?: CandidateProfile; message?: string },
          { data?: CallSession[] },
          { data?: HrScreeningReport[] },
          {
            data?: {
              integrations?: {
                callkaroOutboundConfigured: boolean;
                callkaroLlmConfigured: boolean;
                webhookSecretConfigured: boolean;
              };
            };
          },
        ]) => {
          if (!candRes.data) {
            throw new Error(candRes.message ?? "Candidate not found");
          }
          const c = candRes.data;
          setCandidate(c);
          setName(c.name ?? "");
          setCollege(c.college ?? "");
          setGraduationYear(c.graduationYear ? String(c.graduationYear) : "");
          setCity(c.city ?? "");
          setNoticePeriod(c.noticePeriod ?? "");
          setResumeSummary(c.resumeSummary ?? "");
          setSessions(sessRes.data ?? []);
          setReports((repRes.data ?? []).filter((r) => r.candidateId === candidateId));
          if (healthRes.data?.integrations) {
            setIntegrations(healthRes.data.integrations);
          }
        }
      )
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load applicant");
      })
      .finally(() => setLoading(false));
  }, [candidateId]);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    setError(null);
    try {
      const res = await fetch(`/api/candidates/${candidateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || undefined,
          college: college.trim() || undefined,
          graduationYear: graduationYear.trim() ? Number(graduationYear.trim()) : undefined,
          city: city.trim() || undefined,
          noticePeriod: noticePeriod.trim() || undefined,
          resumeSummary: resumeSummary.trim() || undefined,
        }),
      });
      const json = (await res.json()) as { data?: CandidateProfile; message?: string };
      if (!res.ok || !json.data) {
        throw new Error(json.message ?? "Failed to update candidate");
      }
      setCandidate(json.data);
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none";

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />

      <main className="mx-auto max-w-[1400px] px-5 py-10 sm:px-8 sm:py-14">
        <div className="mb-6">
          <Link
            href="/candidates"
            className="text-xs font-medium text-mute hover:text-ink"
          >
            ← Back to candidates
          </Link>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-line bg-fog p-10 text-sm text-mute">
            Loading candidate workspace...
          </div>
        ) : error || !candidate ? (
          <div className="rounded-3xl border border-line bg-ember/10 p-8 text-sm font-medium text-ember-deep">
            {error ?? "Candidate not found"}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-7">
              <div>
                <h1 className="text-3xl font-semibold tracking-tight text-ink">
                  {candidate.name ?? "Unnamed Applicant"}
                </h1>
                <p className="mt-1.5 text-sm text-mute">
                  {candidate.phoneNumber}
                  {candidate.city ? ` · ${candidate.city}` : ""}
                  {candidate.college ? ` · ${candidate.college}` : ""}
                </p>
              </div>
              {reports[0] && (
                <Link
                  href={`/reports/${reports[0].callSid}`}
                  className="inline-flex h-10 items-center rounded-full bg-go px-5 text-xs font-medium text-white"
                >
                  Open latest report
                </Link>
              )}
            </div>

            {(!integrations.callkaroOutboundConfigured || !integrations.callkaroLlmConfigured) && (
              <div className="mt-6 rounded-2xl border border-ember/30 bg-ember/5 px-5 py-3.5 text-xs text-ink">
                <span className="font-semibold">Environment setup incomplete: </span>
                {!integrations.callkaroOutboundConfigured &&
                  "Add CALLKARO_API_KEY and CALLKARO_AGENT_ID to .env.local for live outbound phone calls. "}
                {!integrations.callkaroLlmConfigured &&
                  "Add CALLKARO_LLM_API_KEY to .env.local for live Web-Interview streaming and LLM resume extraction. "}
                Local webhook simulation and local CV parsing remain active.
              </div>
            )}

            <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
              <form
                onSubmit={handleSaveProfile}
                className="rounded-3xl border border-line bg-fog p-6 lg:col-span-5"
              >
                <h2 className="text-base font-semibold tracking-tight text-ink">
                  Metadata &amp; CV Context
                </h2>
                <p className="mt-1 text-xs text-mute">
                  Sent as CallKaro metadata on the next outbound or resumed call.
                </p>

                <div className="mt-4 space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-ink">Name</label>
                    <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-ink">College</label>
                      <input value={college} onChange={(e) => setCollege(e.target.value)} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-ink">Grad Year</label>
                      <input
                        type="number"
                        value={graduationYear}
                        onChange={(e) => setGraduationYear(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-ink">City</label>
                      <input value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-ink">Notice Period</label>
                      <input value={noticePeriod} onChange={(e) => setNoticePeriod(e.target.value)} className={inputClass} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink">CV / Resume Summary</label>
                    <textarea
                      rows={4}
                      value={resumeSummary}
                      onChange={(e) => setResumeSummary(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                {savedNotice && (
                  <p className="mt-3 text-xs font-medium text-go">
                    Saved applicant metadata.
                  </p>
                )}

                <div className="mt-5 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex h-10 items-center rounded-full border border-ink bg-white px-5 text-xs font-medium text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Update metadata"}
                  </button>
                </div>
              </form>

              <div className="space-y-6 lg:col-span-7">
                <LiveCallPanel
                  candidateId={candidate.id}
                  initialSessions={sessions}
                  initialReports={reports}
                  initialActiveSessionId={sessionIdParam}
                  outboundConfigured={integrations.callkaroOutboundConfigured}
                  onSessionsChange={setSessions}
                  onReportsChange={setReports}
                />

                <WebInterviewRoom
                  candidateId={candidate.id}
                  llmConfigured={integrations.callkaroLlmConfigured}
                  droppedSessionToResume={sessions.find((s) => s.status === "dropped_resumable")}
                  onSessionStarted={(newSess) =>
                    setSessions((prev) => [newSess, ...prev])
                  }
                  onReportGenerated={(newReport) => {
                    setReports((prev) => [
                      newReport,
                      ...prev.filter((r) => r.callSid !== newReport.callSid),
                    ]);
                    setSessions((prev) =>
                      prev.map((s) =>
                        s.id === newReport.sessionId
                          ? {
                              ...s,
                              status:
                                newReport.outcome === "dropped_mid_call"
                                  ? "dropped_resumable"
                                  : "completed",
                            }
                          : s
                      )
                    );
                  }}
                />
              </div>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function CandidateDetailPage() {
  return (
    <Suspense fallback={<div className="p-10 text-sm text-mute">Loading...</div>}>
      <CandidateDetailContent />
    </Suspense>
  );
}
