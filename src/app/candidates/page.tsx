"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { CandidateForm } from "@/components/candidates/CandidateForm";
import { Footer } from "@/components/landing/Footer";
import type { CallSession, CandidateProfile } from "@/types/candidate";

export default function CandidatesPage() {
  const router = useRouter();
  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [callingId, setCallingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/candidates")
      .then((res) => res.json())
      .then((json: { data?: CandidateProfile[] }) => {
        setCandidates(json.data ?? []);
      })
      .catch(() => setError("Failed to load candidates"))
      .finally(() => setLoading(false));
  }, []);

  async function handleQuickCall(candidateId: string) {
    setCallingId(candidateId);
    setError(null);
    try {
      const res = await fetch("/api/calls/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId }),
      });
      const json = (await res.json()) as { data?: CallSession; message?: string };
      if (!res.ok || !json.data) {
        throw new Error(json.message ?? "Failed to start screening call");
      }
      router.push(`/candidates/${candidateId}?sessionId=${json.data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not trigger call");
      setCallingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />

      <main className="mx-auto max-w-[1400px] px-5 py-10 sm:px-8 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-8">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Candidates
            </h1>
            <p className="mt-2 max-w-xl text-sm text-mute sm:text-base">
              Add SDE applicants with partial metadata or CV context, then place and monitor first-round screening calls.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-fog px-4 py-2.5 text-right">
              <p className="text-xs text-mute">In queue</p>
              <p className="text-lg font-semibold tabular-nums text-ink">
                {candidates.length}
              </p>
            </div>
            <Link
              href="/reports"
              className="inline-flex h-11 items-center rounded-full border border-line px-5 text-sm font-medium text-ink transition-colors hover:bg-fog"
            >
              View HR reports
            </Link>
          </div>
        </div>

        {error && (
          <p className="mt-6 rounded-2xl bg-ember/10 px-4 py-3 text-sm font-medium text-ember-deep">
            {error}
          </p>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <CandidateForm
              onCreated={(c) => setCandidates((prev) => [c, ...prev])}
            />
          </div>

          <section className="lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight text-ink">
                Screening Queue
              </h2>
              <span className="text-xs text-mute">
                {loading ? "Loading..." : `${candidates.length} applicants`}
              </span>
            </div>

            {!loading && candidates.length === 0 ? (
              <div className="mt-4 rounded-3xl border border-dashed border-line bg-fog/60 p-10 text-center">
                <p className="text-sm font-medium text-ink">
                  No applicants in the queue yet
                </p>
                <p className="mt-1 text-xs text-mute">
                  Use one of the test presets on the left or enter applicant details to start screening.
                </p>
              </div>
            ) : (
              <ul className="mt-4 space-y-4">
                {candidates.map((c) => {
                  const missing = [
                    !c.college && "College",
                    !c.graduationYear && "Grad year",
                    !c.city && "City",
                    !c.noticePeriod && "Notice period",
                  ].filter(Boolean) as string[];

                  return (
                    <li
                      key={c.id}
                      className="rounded-3xl border border-line bg-white p-5 transition-colors hover:border-ink/30 sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <Link
                              href={`/candidates/${c.id}`}
                              className="text-base font-semibold tracking-tight text-ink hover:text-ember-deep"
                            >
                              {c.name ?? "Unnamed Applicant"}
                            </Link>
                            <span className="rounded-full bg-fog px-2.5 py-0.5 text-xs text-mute">
                              {c.phoneNumber}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-mute">
                            {[c.college, c.graduationYear, c.city, c.noticePeriod]
                              .filter(Boolean)
                              .join(" · ") || "No profile metadata supplied yet"}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/candidates/${c.id}`}
                            className="inline-flex h-9 items-center rounded-full border border-line px-4 text-xs font-medium text-ink transition-colors hover:bg-fog"
                          >
                            Open workspace
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleQuickCall(c.id)}
                            disabled={callingId === c.id}
                            className="inline-flex h-9 items-center rounded-full bg-ink px-4 text-xs font-medium text-white transition-colors hover:bg-ember-deep disabled:opacity-50"
                          >
                            {callingId === c.id ? "Dialing..." : "Call now"}
                          </button>
                        </div>
                      </div>

                      {c.skills && c.skills.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {c.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-full bg-fog px-2.5 py-0.5 text-xs text-ink"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}

                      {c.resumeSummary && (
                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-mute">
                          {c.resumeSummary}
                        </p>
                      )}

                      {missing.length > 0 && (
                        <p className="mt-3 text-[11px] text-mute">
                          AI will ask on call:{" "}
                          <span className="font-medium text-ember-deep">
                            {missing.join(", ")}
                          </span>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
