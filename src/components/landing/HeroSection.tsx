"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Language = "English" | "Hinglish" | "Hindi";
type Line = { who: "agent" | "candidate"; lang: Language; text: string };

/* A short, illustrative call. The language flips to Hinglish the moment the candidate does. */
const script: Line[] = [
  {
    who: "agent",
    lang: "English",
    text: "Hi Aarav, this is HireRight, an automated assistant calling for the hiring team about your SDE application. Is now a good time?",
  },
  { who: "candidate", lang: "Hinglish", text: "Haan, bol sakte hain. Bas das minute hain mere paas." },
  {
    who: "agent",
    lang: "Hinglish",
    text: "Theek hai, quick rakhenge. CV mein aapne Kafka pipeline likhi hai. Consumer lag badhne lage toh sabse pehle kya dekhoge?",
  },
  { who: "candidate", lang: "Hinglish", text: "Partition-wise lag check karunga, phir dekhunga ki rebalance toh nahi ho raha." },
  { who: "agent", lang: "Hinglish", text: "Aur agar rebalance baar-baar ho raha ho, toh config mein kya badlaoge?" },
];

const stageFor = (n: number) => (n <= 2 ? "Confirming details" : n <= 4 ? "CV question 1 of 4" : "Follow-up");

function useCallScript() {
  const [shown, setShown] = useState(1);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(script.length);
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const tick = (n: number) => {
      setShown(n);
      const finished = n >= script.length;
      timer = setTimeout(() => tick(finished ? 1 : n + 1), finished ? 4800 : 2500);
    };
    timer = setTimeout(() => tick(2), 1800);
    return () => clearTimeout(timer);
  }, []);
  return shown;
}

function CallConsole() {
  const shown = useCallScript();
  const visible = script.slice(0, shown);
  const language = script[shown - 1].lang;

  return (
    <div className="mx-auto mt-14 w-full max-w-4xl rounded-3xl border border-white/70 bg-white/75 p-2 shadow-[0_30px_80px_-30px_rgba(60,40,20,0.45)] backdrop-blur-xl sm:mt-20">
      <div className="rounded-[20px] bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-fog text-sm font-medium">AM</span>
            <div className="text-left leading-tight">
              <p className="text-sm font-medium">Aarav Mehta</p>
              <p className="text-xs text-mute">SDE-2, Backend · Sample call</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-ember/10 px-2.5 py-1 font-medium text-ember-deep">
              <span className="live-dot size-1.5 rounded-full bg-ember" />
              On call
            </span>
          </div>
        </div>

        <div className="grid gap-5 pt-5 md:grid-cols-[1fr_200px]">
          <ol className="flex min-h-[270px] flex-col gap-3 text-left" aria-live="polite" aria-label="Live call transcript">
            {visible.map((l, i) => (
              <li
                key={i}
                className={`line-in max-w-[88%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed ${
                  l.who === "agent" ? "self-start rounded-bl-md bg-fog" : "self-end rounded-br-md bg-ink text-white"
                }`}
              >
                {l.text}
              </li>
            ))}
          </ol>

          <dl className="grid grid-cols-2 gap-3 text-left md:grid-cols-1 md:content-start">
            <div className="rounded-xl bg-fog p-3.5">
              <dt className="text-xs text-mute">Speaking in</dt>
              <dd key={language} className="line-in mt-1 text-sm font-medium">{language}</dd>
              <p className="mt-1 text-xs text-mute">Follows the candidate</p>
            </div>
            <div className="rounded-xl bg-fog p-3.5">
              <dt className="text-xs text-mute">Stage</dt>
              <dd key={stageFor(shown)} className="line-in mt-1 text-sm font-medium">{stageFor(shown)}</dd>
              <div className="mt-2 flex h-4 items-center gap-[3px]" aria-hidden="true">
                {[0, 1, 2, 3, 4, 5, 6].map((b) => (
                  <span
                    key={b}
                    className="voice-bar h-full w-[3px] rounded-full bg-ember"
                    style={{ animationDelay: `${b * 0.12}s` }}
                  />
                ))}
              </div>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

export function HeroSection() {
  return (
    <section className="px-3 pb-4 sm:px-4" aria-labelledby="hero-title">
      <div className="hero-sky relative mx-auto max-w-[1400px] overflow-hidden rounded-[28px] px-5 pb-10 pt-16 text-center sm:rounded-[36px] sm:px-10 sm:pb-16 sm:pt-24">
        <h1 id="hero-title" className="display mx-auto max-w-3xl text-[clamp(2.6rem,6.4vw,5.2rem)] text-ink">
          Screen every SDE applicant. Listen to none of the calls.
        </h1>
        <p className="lede mx-auto mt-6 max-w-xl text-base leading-relaxed text-ink/75 sm:text-lg">
          HireRight is an AI recruiter that phones every SDE applicant in English, Hindi or Hinglish, asks questions
          from their CV, and sends HR a scored report.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/candidates"
            className="inline-flex h-12 items-center rounded-full bg-ink px-7 text-sm font-medium text-white transition-colors hover:bg-ember-deep"
          >
            Start screening
          </Link>
          <Link
            href="/reports"
            className="inline-flex h-12 items-center rounded-full border border-ink/15 bg-white/60 px-7 text-sm font-medium backdrop-blur transition-colors hover:bg-white"
          >
            View reports
          </Link>
        </div>

        <CallConsole />
      </div>

    </section>
  );
}
