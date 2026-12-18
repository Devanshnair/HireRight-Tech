"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import type { CallSession, HrScreeningReport } from "@/types/candidate";

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface WebInterviewRoomProps {
  candidateId: string;
  llmConfigured: boolean;
  droppedSessionToResume?: CallSession;
  onSessionStarted?: (session: CallSession) => void;
  onReportGenerated?: (report: HrScreeningReport) => void;
}

export function WebInterviewRoom({
  candidateId,
  llmConfigured,
  droppedSessionToResume,
  onSessionStarted,
  onReportGenerated,
}: WebInterviewRoomProps) {
  const [session, setSession] = useState<CallSession | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [streamingReply, setStreamingReply] = useState("");
  const [input, setInput] = useState("");
  const [interimSpeech, setInterimSpeech] = useState("");
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [speakReplies, setSpeakReplies] = useState(true);
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [busy, setBusy] = useState<"starting" | "streaming" | "completing" | null>(null);
  const [completedReport, setCompletedReport] = useState<HrScreeningReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startedAtRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    return () => {
      recognitionRef.current?.stop();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingReply, interimSpeech]);

  function speakText(text: string) {
    if (!speakReplies || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === "hi" ? "hi-IN" : "en-IN";
    utterance.rate = 1.02;
    window.speechSynthesis.speak(utterance);
  }

  async function requestAiTurn(activeSessionId: string, history: ChatTurn[]) {
    setBusy("streaming");
    setStreamingReply("");
    setError(null);

    try {
      const res = await fetch("/api/interview/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: activeSessionId, messages: history }),
      });

      if (!res.ok || !res.body) {
        const json = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(json.message ?? "CallKaro LLM stream failed.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assembled = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith("data:")) continue;
          const payloadStr = line.slice(5).trim();
          if (!payloadStr) continue;
          try {
            const payload = JSON.parse(payloadStr) as {
              token?: string;
              done?: boolean;
              fullReply?: string;
            };
            if (payload.token) {
              assembled += payload.token;
              setStreamingReply(assembled);
            }
            if (payload.done && payload.fullReply) {
              assembled = payload.fullReply;
            }
          } catch {
            // Skip malformed SSE frame
          }
        }
      }

      const finalText = assembled.trim();
      if (finalText) {
        setMessages([...history, { role: "assistant", content: finalText }]);
        speakText(finalText);
      }
      setStreamingReply("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to stream interviewer response.");
      setStreamingReply("");
    } finally {
      setBusy(null);
    }
  }

  async function startInterview(resumeSessionId?: string) {
    setBusy("starting");
    setError(null);
    setCompletedReport(null);
    setMessages([]);
    setStreamingReply("");

    try {
      const res = await fetch("/api/interview/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId,
          language,
          ...(resumeSessionId ? { resumeFromSessionId: resumeSessionId } : {}),
        }),
      });
      const json = (await res.json()) as {
        data?: { session: CallSession };
        message?: string;
      };
      if (!res.ok || !json.data?.session) {
        throw new Error(json.message ?? "Could not start web interview session.");
      }

      const newSession = json.data.session;
      startedAtRef.current = Date.now();
      setSession(newSession);
      onSessionStarted?.(newSession);
      await requestAiTurn(newSession.id, []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start web interview.");
      setBusy(null);
    }
  }

  async function sendCandidateTurn(text: string) {
    const trimmed = text.trim();
    if (!session || !trimmed || busy !== null) return;
    const nextHistory: ChatTurn[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextHistory);
    setInput("");
    setInterimSpeech("");
    await requestAiTurn(session.id, nextHistory);
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    await sendCandidateTurn(input);
  }

  function toggleMic() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;

    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = language === "hi" ? "hi-IN" : "en-IN";

    rec.onresult = (event) => {
      let interim = "";
      let finalized = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalized += chunk + " ";
        } else {
          interim += chunk;
        }
      }
      setInterimSpeech(interim);
      if (finalized.trim()) {
        setListening(false);
        void sendCandidateTurn(finalized);
      }
    };

    rec.onerror = (event) => {
      setListening(false);
      setInterimSpeech("");
      if (event.error !== "no-speech" && event.error !== "aborted") {
        setError(`Speech recognition error: ${event.error}`);
      }
    };

    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  async function finishInterview(dropped: boolean) {
    if (!session) return;
    recognitionRef.current?.stop();
    setListening(false);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setBusy("completing");
    setError(null);
    const durationSec = startedAtRef.current
      ? Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
      : undefined;

    try {
      const res = await fetch("/api/interview/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          messages,
          dropped,
          durationSec,
        }),
      });
      const json = (await res.json()) as {
        data?: HrScreeningReport;
        message?: string;
      };
      if (!res.ok || !json.data) {
        throw new Error(json.message ?? "Could not finalize web interview.");
      }

      setSession((prev) =>
        prev
          ? {
              ...prev,
              status: dropped ? "dropped_resumable" : "completed",
            }
          : null,
      );
      setCompletedReport(json.data);
      onReportGenerated?.(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save interview report.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="rounded-3xl border border-line bg-white p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-ink">
            Live Web Interview &amp; Streaming Transcript
          </h2>
          <p className="mt-1 text-sm text-mute">
            Streams Riya&apos;s turns word-by-word via CallKaro LLM (`arjuna-2.5`) with browser mic support and dropped-context resume.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Web interview language"
            value={language}
            disabled={session !== null && session.status === "in_progress"}
            onChange={(e) => setLanguage(e.target.value as "en" | "hi")}
            className="h-9 rounded-full border border-line bg-fog px-3.5 text-xs font-medium text-ink focus:border-ink focus:outline-none disabled:opacity-60"
          >
            <option value="en">English (en-IN)</option>
            <option value="hi">Hindi (hi-IN)</option>
          </select>

          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-line bg-fog px-3.5 text-xs text-ink">
            <input
              type="checkbox"
              checked={speakReplies}
              onChange={(e) => setSpeakReplies(e.target.checked)}
              className="accent-ink"
            />
            Voice playback
          </label>

          {!session || session.status !== "in_progress" ? (
            <div className="flex flex-wrap gap-2">
              {droppedSessionToResume && (
                <button
                  type="button"
                  onClick={() => startInterview(droppedSessionToResume.id)}
                  disabled={!llmConfigured || busy !== null}
                  className="inline-flex h-9 items-center rounded-full border border-ember bg-ember/10 px-4 text-xs font-medium text-ember-deep transition-colors hover:bg-ember/20 disabled:opacity-50"
                >
                  {busy === "starting" ? "Resuming..." : "Resume dropped interview"}
                </button>
              )}
              <button
                type="button"
                onClick={() => startInterview()}
                disabled={!llmConfigured || busy !== null}
                className="inline-flex h-9 items-center rounded-full bg-ink px-4 text-xs font-medium text-white transition-colors hover:bg-ember-deep disabled:opacity-50"
              >
                {busy === "starting" ? "Connecting..." : "Start web interview"}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => finishInterview(true)}
                disabled={busy !== null}
                className="inline-flex h-9 items-center rounded-full border border-ember/50 px-4 text-xs font-medium text-ember-deep transition-colors hover:bg-ember/10 disabled:opacity-50"
              >
                Simulate drop mid-call
              </button>
              <button
                type="button"
                onClick={() => finishInterview(false)}
                disabled={busy !== null}
                className="inline-flex h-9 items-center rounded-full bg-go px-4 text-xs font-medium text-white transition-colors hover:opacity-90 disabled:opacity-50"
              >
                {busy === "completing" ? "Scoring..." : "Finish & save report"}
              </button>
            </div>
          )}
        </div>
      </div>

      {!llmConfigured && (
        <div className="mt-4 rounded-2xl border border-ember/30 bg-ember/5 px-4 py-3 text-xs text-ink">
          Live Web-Interview requires <code className="rounded bg-fog px-1 py-0.5">CALLKARO_LLM_API_KEY</code> in <code className="rounded bg-fog px-1 py-0.5">.env.local</code>.
        </div>
      )}

      {error && (
        <p className="mt-4 rounded-2xl border border-ember/40 bg-ember/5 px-4 py-3 text-sm text-ember-deep">
          {error}
        </p>
      )}

      {(messages.length > 0 || streamingReply || session?.status === "in_progress") && (
        <div className="mt-5 rounded-2xl border border-line bg-fog p-4">
          <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
            {messages.map((turn, idx) => (
              <div
                key={idx}
                className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  turn.role === "assistant"
                    ? "bg-white text-ink ring-1 ring-line"
                    : "ml-6 bg-ink text-white"
                }`}
              >
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider opacity-60">
                  {turn.role === "assistant" ? "Riya · AI Interviewer" : "Applicant"}
                </span>
                {turn.content}
              </div>
            ))}

            {streamingReply && (
              <div className="rounded-2xl bg-white px-4 py-3 text-sm leading-relaxed text-ink ring-1 ring-ember/40">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-ember-deep">
                  Riya · Streaming...
                </span>
                {streamingReply}
                <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-ember align-middle" />
              </div>
            )}

            {interimSpeech && (
              <div className="ml-6 rounded-2xl border border-dashed border-ink/30 bg-white/70 px-4 py-2.5 text-xs italic text-mute">
                Listening: {interimSpeech}...
              </div>
            )}
            <div ref={transcriptEndRef} />
          </div>

          {session?.status === "in_progress" && (
            <form onSubmit={handleFormSubmit} className="mt-4 flex flex-wrap gap-2">
              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleMic}
                  disabled={busy !== null}
                  className={`inline-flex h-10 items-center rounded-full px-4 text-xs font-medium transition-colors ${
                    listening
                      ? "bg-ember text-white"
                      : "border border-line bg-white text-ink hover:border-ink"
                  } disabled:opacity-50`}
                >
                  {listening ? "Stop mic" : "Speak reply"}
                </button>
              )}
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={busy !== null}
                placeholder="Type candidate response (or use Speak reply)..."
                className="h-10 min-w-[200px] flex-1 rounded-full border border-line bg-white px-4 text-sm text-ink placeholder:text-mute/70 focus:border-ink focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!input.trim() || busy !== null}
                className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-xs font-medium text-white transition-colors hover:bg-ember-deep disabled:opacity-50"
              >
                {busy === "streaming" ? "Riya speaking..." : "Send"}
              </button>
            </form>
          )}
        </div>
      )}

      {completedReport && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-fog px-4 py-3 text-sm">
          <div>
            <span className="font-medium text-ink">
              {completedReport.outcome === "dropped_mid_call"
                ? "Dropped context checkpoint saved"
                : "Web screening report generated"}
            </span>
            <p className="text-xs text-mute">
              Recommendation: {completedReport.technicalEvaluation.recommendation} · Outcome: {completedReport.outcome}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {completedReport.outcome === "dropped_mid_call" && session && (
              <button
                type="button"
                onClick={() => startInterview(session.id)}
                disabled={!llmConfigured || busy !== null}
                className="inline-flex h-9 items-center rounded-full bg-ember px-4 text-xs font-medium text-white transition-colors hover:bg-ember-deep"
              >
                Resume from saved context
              </button>
            )}
            <Link
              href={`/reports/${encodeURIComponent(completedReport.callSid)}`}
              className="inline-flex h-9 items-center rounded-full bg-ink px-4 text-xs font-medium text-white transition-colors hover:bg-ember-deep"
            >
              View HR report
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
