"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CallLifecycleStatus, CallSession, CallStreamEvent, HrScreeningReport } from "@/types/candidate";

interface LiveTranscriptEntry {
  speaker: "agent" | "candidate" | "system";
  text: string;
  final: boolean;
}

interface LiveCallPanelProps {
  candidateId: string;
  initialSessions: CallSession[];
  initialReports: HrScreeningReport[];
  initialActiveSessionId?: string;
  outboundConfigured?: boolean;
  onSessionsChange?: (sessions: CallSession[]) => void;
  onReportsChange?: (reports: HrScreeningReport[]) => void;
}

const STATUS_BADGE: Record<CallLifecycleStatus, { label: string; style: string }> = {
  queued: { label: "Queued / Dialing", style: "bg-sky/15 text-sky-deep" },
  in_progress: { label: "In Progress", style: "bg-ember/15 text-ember-deep" },
  completed: { label: "Completed", style: "bg-go/15 text-go" },
  dropped_resumable: { label: "Dropped (Resumable)", style: "bg-ember/15 text-ember-deep" },
  failed: { label: "Failed", style: "bg-ink/10 text-ink" },
};

export function LiveCallPanel({
  candidateId,
  initialSessions,
  initialReports,
  initialActiveSessionId,
  outboundConfigured = true,
  onSessionsChange,
  onReportsChange,
}: LiveCallPanelProps) {
  const [sessions, setSessions] = useState<CallSession[]>(initialSessions);
  const [reports, setReports] = useState<HrScreeningReport[]>(initialReports);
  const [activeSessionId, setActiveSessionId] = useState<string | undefined>(
    initialActiveSessionId ?? initialSessions[0]?.id
  );
  const [language, setLanguage] = useState<"auto" | "en" | "hi">("auto");
  const [autoResumeOnDrop, setAutoResumeOnDrop] = useState(true);
  const [events, setEvents] = useState<CallStreamEvent[]>([]);
  const [transcriptLines, setTranscriptLines] = useState<LiveTranscriptEntry[]>([]);
  const [showSimulator, setShowSimulator] = useState(false);
  const [webhookSecretInput, setWebhookSecretInput] = useState("");
  const [busyAction, setBusyAction] = useState<"trigger" | "resume" | "simulate" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sessionsRef = useRef<CallSession[]>(sessions);

  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);

  useEffect(() => {
    setSessions(initialSessions);
  }, [initialSessions]);

  useEffect(() => {
    setReports(initialReports);
  }, [initialReports]);

  useEffect(() => {
    if (!activeSessionId && initialSessions[0]?.id) {
      setActiveSessionId(initialSessions[0].id);
    }
  }, [activeSessionId, initialSessions]);

  const activeSession = sessions.find((s) => s.id === activeSessionId);

  useEffect(() => {
    if (!activeSessionId) return;
    setEvents([]);
    setTranscriptLines([]);
    const source = new EventSource(`/api/calls/${activeSessionId}/stream`);

    const onEvent = (e: MessageEvent) => {
      try {
        const parsed = JSON.parse(e.data) as CallStreamEvent;
        setEvents((prev) => [...prev.slice(-14), parsed]);
        const currentTarget = sessionsRef.current.find((s) => s.id === activeSessionId);
        const nextCallSid = parsed.callSid ?? currentTarget?.callSid;
        if (
          currentTarget &&
          (currentTarget.status !== parsed.status || currentTarget.callSid !== nextCallSid)
        ) {
          const updated = sessionsRef.current.map((s) =>
            s.id === activeSessionId
              ? { ...s, status: parsed.status, callSid: nextCallSid }
              : s
          );
          sessionsRef.current = updated;
          setSessions(updated);
          onSessionsChange?.(updated);
        }

        if (parsed.type === "transcript_chunk" && parsed.payload) {
          const speaker =
            parsed.payload.speaker === "candidate" ? "candidate" : "agent";
          const token = typeof parsed.payload.token === "string" ? parsed.payload.token : "";
          const text = typeof parsed.payload.text === "string" ? parsed.payload.text : "";
          const isFinal = Boolean(parsed.payload.final);

          setTranscriptLines((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (!isFinal && token) {
              if (last && last.speaker === speaker && !last.final) {
                copy[copy.length - 1] = { ...last, text: last.text + token };
              } else {
                copy.push({ speaker, text: token, final: false });
              }
              return copy;
            }
            if (isFinal && text) {
              if (last && last.speaker === speaker && !last.final) {
                copy[copy.length - 1] = { speaker, text, final: true };
              } else {
                copy.push({ speaker, text, final: true });
              }
            }
            return copy;
          });
        }

        if (parsed.type === "transcript_ready" && parsed.payload) {
          const fullText =
            typeof parsed.payload.transcription === "string"
              ? parsed.payload.transcription
              : "";
          if (fullText) {
            setTranscriptLines([{ speaker: "system", text: fullText, final: true }]);
          }
        }

        if (parsed.type === "report_ready") {
          fetch("/api/reports")
            .then((r) => r.json())
            .then((res: { data?: HrScreeningReport[] }) => {
              if (res.data) {
                const filtered = res.data.filter((rep) => rep.candidateId === candidateId);
                setReports(filtered);
                onReportsChange?.(filtered);
              }
            })
            .catch(() => {});
        }
      } catch {
        // Ignore malformed keepalive frames
      }
    };

    source.addEventListener("snapshot", onEvent);
    source.addEventListener("status", onEvent);
    source.addEventListener("transcript_chunk", onEvent);
    source.addEventListener("transcript_ready", onEvent);
    source.addEventListener("report_ready", onEvent);
    source.addEventListener("resume_scheduled", onEvent);

    return () => {
      source.close();
    };
  }, [activeSessionId, candidateId]);

  async function handleTriggerCall() {
    setBusyAction("trigger");
    setError(null);
    try {
      const res = await fetch("/api/calls/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId,
          autoResumeOnDrop,
          ...(language !== "auto" ? { language } : {}),
        }),
      });
      const json = (await res.json()) as { data?: CallSession; message?: string };
      if (!res.ok || !json.data) {
        throw new Error(json.message ?? "Failed to trigger screening call");
      }
      const next = [json.data!, ...sessionsRef.current];
      sessionsRef.current = next;
      setSessions(next);
      onSessionsChange?.(next);
      setActiveSessionId(json.data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not trigger call");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSimulateWebhook(outcome: "dropped_mid_call" | "completed_screening") {
    const callSid = activeSession?.callSid || `sim_${Date.now()}`;
    setBusyAction("simulate");
    setError(null);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (webhookSecretInput.trim()) {
        headers["x-webhook-secret"] = webhookSecretInput.trim();
      }
      const res = await fetch("/api/webhooks/callkaro", {
        method: "POST",
        headers,
        body: JSON.stringify({
          event: "call_ended",
          data: {
            callSid,
            status: "completed",
            duration: outcome === "dropped_mid_call" ? 68 : 235,
            transcription:
              outcome === "dropped_mid_call"
                ? "AI: Hi! I am Riya from HireRight Tech calling about your SDE application. Applicant: Yes, hi. AI: Could you share your notice period? Applicant: 30 days. AI: Great, tell me about a recent backend service you built..."
                : "AI: Hi! I am Riya from HireRight Tech. Applicant: Hi Riya, please go ahead. AI: Walk me through your main backend project and how you handled latency and DB failures. Applicant: Built Node.js + PostgreSQL microservice with Redis caching and idempotent retries.",
            metadata: activeSession?.metadataSent ?? {},
            post_call: {
              call_outcome: outcome,
              notice_period: "30 days",
              preferred_language: language === "hi" ? "Hindi" : "English",
              primary_tech_stack: "Node.js, TypeScript, PostgreSQL",
              technical_qa_summary:
                outcome === "dropped_mid_call"
                  ? "Call disconnected during Q1 architecture walkthrough; notice period confirmed."
                  : "Strong explanation of Node.js/PostgreSQL caching, indexing, and idempotent retry handling.",
              dsa_score: outcome === "dropped_mid_call" ? undefined : 4,
              backend_cs_score: outcome === "dropped_mid_call" ? undefined : 4,
              communication_score: 4,
              overall_rating: outcome === "dropped_mid_call" ? undefined : 4,
              shortlist_recommendation: outcome === "dropped_mid_call" ? "hold" : "shortlist",
              hr_shortlist_notes:
                outcome === "dropped_mid_call"
                  ? "Simulated mid-call drop for context-recovery verification."
                  : "Simulated completed screening call.",
            },
          },
        }),
      });
      const json = (await res.json()) as { message?: string };
      if (!res.ok) {
        throw new Error(json.message ?? "Webhook simulation failed");
      }

      const [sessRes, repRes] = await Promise.all([
        fetch(`/api/calls?candidateId=${candidateId}`).then((r) => r.json()) as Promise<{ data?: CallSession[] }>,
        fetch("/api/reports").then((r) => r.json()) as Promise<{ data?: HrScreeningReport[] }>,
      ]);
      if (sessRes.data) {
        setSessions(sessRes.data);
        onSessionsChange?.(sessRes.data);
      }
      if (repRes.data) {
        const filtered = repRes.data.filter((rep) => rep.candidateId === candidateId);
        setReports(filtered);
        onReportsChange?.(filtered);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Webhook simulation failed");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleResumeCall(sessionId: string) {
    setBusyAction("resume");
    setError(null);
    try {
      const res = await fetch(`/api/calls/${sessionId}/resume`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = (await res.json()) as { data?: CallSession; message?: string };
      if (!res.ok || !json.data) {
        throw new Error(json.message ?? "Failed to resume dropped call");
      }
      const next = [json.data!, ...sessionsRef.current];
      sessionsRef.current = next;
      setSessions(next);
      onSessionsChange?.(next);
      setActiveSessionId(json.data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resume call");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-line bg-white p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-ink">
              Screening Call Control
            </h2>
            <p className="mt-1 text-sm text-mute">
              Triggers an outbound CallKaro screening call and monitors webhook status in real time.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-fog px-3.5 text-xs text-ink">
              <input
                type="checkbox"
                checked={autoResumeOnDrop}
                onChange={(e) => setAutoResumeOnDrop(e.target.checked)}
                className="accent-ink"
              />
              Auto-resume if dropped
            </label>

            <select
              aria-label="Initial call language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as "auto" | "en" | "hi")}
              className="h-10 rounded-full border border-line bg-fog px-4 text-xs font-medium text-ink focus:border-ink focus:outline-none"
            >
              <option value="auto">Auto (Follows caller)</option>
              <option value="en">Start in English</option>
              <option value="hi">Start in Hindi</option>
            </select>

            <button
              type="button"
              onClick={handleTriggerCall}
              disabled={busyAction !== null || !outboundConfigured}
              className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-medium text-white transition-colors hover:bg-ember-deep disabled:opacity-50"
            >
              {busyAction === "trigger" ? "Dialing..." : "Trigger screening call"}
            </button>
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-ember/10 px-4 py-3 text-xs font-medium text-ember-deep">
            {error}
          </p>
        )}

        {activeSession && (
          <div className="mt-6 rounded-2xl bg-night p-5 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-5 items-center gap-[3px]" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((b) => (
                    <span
                      key={b}
                      className={`w-[3px] rounded-full ${
                        activeSession.status === "queued" || activeSession.status === "in_progress"
                          ? "voice-bar h-full bg-sky"
                          : "h-2 bg-white/30"
                      }`}
                      style={{ animationDelay: `${b * 0.12}s` }}
                    />
                  ))}
                </div>
                <div>
                  <p className="text-sm font-medium">
                    Attempt #{activeSession.attemptNumber}
                    {activeSession.parentSessionId ? " (Context Resumed)" : ""}
                  </p>
                  <p className="text-xs text-white/60">
                    Session: {activeSession.id.slice(0, 8)}
                    {activeSession.callSid ? ` · CallSid: ${activeSession.callSid}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    activeSession.status === "completed"
                      ? "bg-go/20 text-emerald-300"
                      : "bg-white/10 text-sky"
                  }`}
                >
                  {STATUS_BADGE[activeSession.status].label}
                </span>

                {activeSession.status === "dropped_resumable" && (
                  <button
                    type="button"
                    onClick={() => handleResumeCall(activeSession.id)}
                    disabled={busyAction !== null}
                    className="inline-flex h-8 items-center rounded-full bg-ember px-4 text-xs font-medium text-white transition-colors hover:bg-ember-deep disabled:opacity-50"
                  >
                    {busyAction === "resume" ? "Resuming..." : "Resume dropped call"}
                  </button>
                )}
              </div>
            </div>

            {transcriptLines.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-white/50">
                  Live Transcript Stream
                </p>
                <div className="max-h-40 space-y-1.5 overflow-y-auto text-xs leading-relaxed text-white/85">
                  {transcriptLines.map((line, i) => (
                    <p key={i}>
                      <span className="font-semibold text-sky">
                        {line.speaker === "agent"
                          ? "Riya: "
                          : line.speaker === "candidate"
                            ? "Applicant: "
                            : ""}
                      </span>
                      {line.text}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {events.length > 0 && (
              <ul className="mt-4 space-y-1.5 border-t border-white/10 pt-3 text-xs text-white/70">
                {events.map((evt, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-4">
                    <span>
                      <span className="font-medium text-white">{evt.type}</span> ·{" "}
                      {STATUS_BADGE[evt.status]?.label ?? evt.status}
                    </span>
                    <span className="tabular-nums text-white/45">
                      {new Date(evt.timestamp).toLocaleTimeString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="mt-4 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => setShowSimulator((v) => !v)}
            className="text-xs font-medium text-mute underline-offset-4 hover:text-ink hover:underline"
          >
            {showSimulator ? "Hide local webhook simulator" : "Local dev: Simulate CallKaro webhook event"}
          </button>

          {showSimulator && (
            <div className="mt-3 rounded-2xl border border-line bg-fog p-4">
              <p className="text-xs text-mute">
                Dispatches a test <code className="rounded bg-white px-1 py-0.5">call_ended</code> payload to{" "}
                <code className="rounded bg-white px-1 py-0.5">/api/webhooks/callkaro</code>{" "}
                {activeSession?.callSid ? `for ${activeSession.callSid}` : "(creates a simulated callSid)"}.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="password"
                  value={webhookSecretInput}
                  onChange={(e) => setWebhookSecretInput(e.target.value)}
                  placeholder="Optional WEBHOOK_SECRET"
                  className="h-8 rounded-full border border-line bg-white px-3 text-xs text-ink focus:border-ink focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleSimulateWebhook("dropped_mid_call")}
                  disabled={busyAction !== null}
                  className="inline-flex h-8 items-center rounded-full border border-ember/50 bg-white px-3.5 text-xs font-medium text-ember-deep hover:bg-ember/5 disabled:opacity-50"
                >
                  Simulate dropped_mid_call
                </button>
                <button
                  type="button"
                  onClick={() => handleSimulateWebhook("completed_screening")}
                  disabled={busyAction !== null}
                  className="inline-flex h-8 items-center rounded-full bg-ink px-3.5 text-xs font-medium text-white hover:bg-ember-deep disabled:opacity-50"
                >
                  Simulate completed_screening
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-white p-6 sm:p-7">
        <h3 className="text-base font-semibold tracking-tight text-ink">
          Call History &amp; Reports ({sessions.length})
        </h3>
        {sessions.length === 0 ? (
          <p className="mt-3 text-sm text-mute">
            No calls placed for this applicant yet.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {sessions.map((s) => {
              const linkedReport = reports.find(
                (r) => r.sessionId === s.id || (s.callSid && r.callSid === s.callSid)
              );
              const badge = STATUS_BADGE[s.status];
              return (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-fog px-4 py-3.5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-ink">
                        Attempt #{s.attemptNumber}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.style}`}>
                        {badge.label}
                      </span>
                      {s.parentSessionId && (
                        <span className="rounded-full bg-sky/15 px-2.5 py-0.5 text-xs font-medium text-sky-deep">
                          Resumed context
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-mute">
                      {new Date(s.createdAt).toLocaleString()}
                      {s.callSid ? ` · ${s.callSid}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSessionId(s.id)}
                      className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink hover:border-ink"
                    >
                      Monitor
                    </button>
                    {s.status === "dropped_resumable" && (
                      <button
                        type="button"
                        onClick={() => handleResumeCall(s.id)}
                        disabled={busyAction !== null}
                        className="rounded-full bg-ember px-3 py-1.5 text-xs font-medium text-white hover:bg-ember-deep disabled:opacity-50"
                      >
                        Resume
                      </button>
                    )}
                    {linkedReport && (
                      <Link
                        href={`/reports/${linkedReport.callSid}`}
                        className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white hover:bg-ember-deep"
                      >
                        View report
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
