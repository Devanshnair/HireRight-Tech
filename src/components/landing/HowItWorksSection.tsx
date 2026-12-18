"use client";

import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/landing/icons";

function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex h-[340px] w-full items-center justify-center overflow-hidden rounded-2xl bg-white ring-1 ring-line sm:h-[370px]">
      {children}
    </div>
  );
}

/* 1 — The phone rings, the right person is confirmed */
function ConfirmVisual() {
  const checks = ["Name", "Role", "Number"];
  return (
    <Stage>
      <div className="flex flex-col items-center">
        <div className="relative flex size-24 items-center justify-center">
          {[0, 0.8, 1.6].map((d) => (
            <span key={d} className="ring-pulse absolute inset-0 rounded-full border border-ember/60" style={{ animationDelay: `${d}s` }} />
          ))}
          <span className="relative flex size-20 items-center justify-center rounded-full bg-ink text-xl font-medium text-white">AM</span>
          <span className="absolute -right-1 -top-1 flex size-8 items-center justify-center rounded-full bg-ember text-white ring-4 ring-white">
            <Icon name="phone" className="size-4" />
          </span>
        </div>
        <ul className="mt-10 flex flex-wrap justify-center gap-2.5 px-4">
          {checks.map((c, i) => (
            <li
              key={c}
              className="line-in inline-flex items-center gap-1.5 rounded-full bg-go/10 py-1.5 pl-2 pr-3.5 text-sm font-medium text-go"
              style={{ animationDelay: `${0.5 + i * 0.45}s` }}
            >
              <Icon name="check" className="size-4" />
              {c}
            </li>
          ))}
        </ul>
      </div>
    </Stage>
  );
}

/* 2 — Four slots, three filled, one being asked */
function BasicsVisual() {
  const tiles: { icon: IconName; label: string; value?: string }[] = [
    { icon: "cap", label: "College", value: "NIT Warangal" },
    { icon: "calendar", label: "Graduated", value: "2021" },
    { icon: "pin", label: "City", value: "Pune" },
    { icon: "clock", label: "Notice period" },
  ];
  return (
    <Stage>
      <div className="grid w-full max-w-[340px] grid-cols-2 gap-3 px-4">
        {tiles.map((t, i) => (
          <div
            key={t.label}
            className={`line-in rounded-2xl p-4 ${t.value ? "bg-fog" : "bg-ember/5 ring-1 ring-ember/40"}`}
            style={{ animationDelay: `${i * 0.12}s` }}
          >
            <span className={`flex size-9 items-center justify-center rounded-full ${t.value ? "bg-white text-ink" : "bg-ember text-white"}`}>
              <Icon name={t.icon} className="size-[18px]" />
            </span>
            <p className="mt-3 text-xs text-mute">{t.label}</p>
            {t.value ? (
              <p className="mt-0.5 text-sm font-medium">{t.value}</p>
            ) : (
              <p className="mt-2 flex h-5 items-center gap-1" aria-label="Asking now">
                {[0, 0.15, 0.3].map((d) => (
                  <span key={d} className="typing-dot size-1.5 rounded-full bg-ember" style={{ animationDelay: `${d}s` }} />
                ))}
              </p>
            )}
          </div>
        ))}
      </div>
    </Stage>
  );
}

/* 3 — A line from the CV becomes a question, which branches */
function CvVisual() {
  return (
    <Stage>
      <div className="flex items-center gap-1 px-4 sm:gap-3 sm:px-6">
        <div className="w-[128px] shrink-0 rounded-xl bg-white p-3.5 shadow-[0_14px_34px_-14px_rgba(20,22,28,0.35)] ring-1 ring-line">
          <div className="h-2 w-12 rounded-full bg-ink/80" />
          <div className="mt-3.5 space-y-2">
            <div className="h-1.5 w-full rounded-full bg-fog" />
            <div className="h-1.5 w-4/5 rounded-full bg-fog" />
            <div className="rounded-md bg-ember/15 px-1.5 py-1 text-[11px] font-medium text-ember-deep">Kafka pipeline</div>
            <div className="h-1.5 w-full rounded-full bg-fog" />
            <div className="h-1.5 w-3/5 rounded-full bg-fog" />
            <div className="h-1.5 w-4/5 rounded-full bg-fog" />
          </div>
        </div>

        <svg viewBox="0 0 56 20" className="w-9 shrink-0 sm:w-14" fill="none" aria-hidden="true">
          <path d="M2 10h46" stroke="#ff6a1f" strokeWidth="1.5" strokeDasharray="4 5" strokeLinecap="round" className="dash-flow" />
          <path d="M45 5.5l6 4.5-6 4.5" stroke="#ff6a1f" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>

        <div className="w-[140px] shrink-0 sm:w-[150px]">
          <p className="rounded-2xl rounded-bl-md bg-ink px-4 py-2.5 text-center text-sm text-white">Why does lag grow?</p>
          <svg viewBox="0 0 100 26" preserveAspectRatio="none" className="mt-1 h-6 w-full" fill="none" aria-hidden="true">
            <path d="M50 0v8M50 8C50 18 25 12 25 26M50 8C50 18 75 12 75 26" stroke="#cfd1d6" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="grid grid-cols-2 gap-2">
            <span className="rounded-full border border-ember/50 bg-ember/10 py-1 text-center text-xs font-medium text-ember-deep">Deeper</span>
            <span className="rounded-full border border-sky/60 bg-sky/10 py-1 text-center text-xs font-medium text-sky-deep">Simpler</span>
          </div>
        </div>
      </div>
    </Stage>
  );
}

/* 4 — The report */
function ReportVisual() {
  const bars = [
    ["Fundamentals", 4],
    ["Problem solving", 4],
    ["Communication", 5],
  ] as const;
  return (
    <Stage>
      <div className="w-full max-w-[340px] px-5">
        <div className="flex items-end justify-between">
          <p className="font-serif text-5xl leading-none">
            4.0<span className="text-lg text-mute"> / 5</span>
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-go/10 py-1.5 pl-2 pr-3.5 text-sm font-medium text-go">
            <Icon name="check" className="size-4" />
            Shortlist
          </span>
        </div>
        <div className="mt-8 space-y-4">
          {bars.map(([name, score], i) => (
            <div key={name}>
              <div className="mb-1.5 flex justify-between text-xs">
                <span>{name}</span>
                <span className="text-mute">{score}/5</span>
              </div>
              <div className="h-1.5 rounded-full bg-fog">
                <div className="grow-x h-full rounded-full bg-ember" style={{ width: `${score * 20}%`, animationDelay: `${0.15 + i * 0.12}s` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Stage>
  );
}

const steps = [
  { id: "confirm", title: "Confirm details", body: "Checks it’s the right person, role and number.", visual: <ConfirmVisual /> },
  { id: "basics", title: "Collect the basics", body: "Asks only for what’s missing: college, year, city, notice period.", visual: <BasicsVisual /> },
  { id: "cv", title: "Ask from the CV", body: "Three to five questions built from their own projects.", visual: <CvVisual /> },
  { id: "report", title: "Get the report", body: "Scores, transcript, recording and a shortlist call.", visual: <ReportVisual /> },
];

export function HowItWorksSection() {
  const [active, setActive] = useState(0);
  const current = steps[active];

  return (
    <section id="how-it-works" className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8 sm:py-32" aria-labelledby="how-title">
      <div className="mx-auto max-w-2xl text-center">
        <h2 id="how-title" className="display text-[clamp(2.2rem,4.6vw,3.8rem)]">
          From applicant list to shortlist in four steps.
        </h2>
      </div>

      <div className="mt-14 grid gap-5 lg:mt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-8">
        <ul className="flex flex-col justify-center" role="tablist" aria-label="Screening steps" aria-orientation="vertical">
          {steps.map((s, i) => {
            const on = i === active;
            return (
              <li key={s.id}>
                <button
                  role="tab"
                  id={`tab-${s.id}`}
                  aria-selected={on}
                  aria-controls="step-panel"
                  onClick={() => setActive(i)}
                  className={`w-full border-l-2 py-5 pl-6 pr-4 text-left transition-colors ${on ? "border-ink" : "border-line hover:border-mute"}`}
                >
                  <span className="flex items-center gap-3">
                    <span className={`text-sm tabular-nums ${on ? "text-ember-deep" : "text-mute"}`}>{i + 1}</span>
                    <span className={`text-lg font-medium tracking-tight ${on ? "text-ink" : "text-mute"}`}>{s.title}</span>
                  </span>
                  <span className={`grid transition-[grid-template-rows] duration-300 ease-out ${on ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <span className="overflow-hidden">
                      <span className="mt-2 block max-w-sm pl-7 text-[15px] leading-relaxed text-mute">{s.body}</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div id="step-panel" role="tabpanel" aria-labelledby={`tab-${current.id}`} className="rounded-3xl bg-fog p-3 sm:p-5">
          <div key={current.id} className="line-in">
            {current.visual}
          </div>
        </div>
      </div>
    </section>
  );
}
