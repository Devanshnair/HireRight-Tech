"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Icon, SvgIcon } from "@/components/landing/icons";

const darkVars = {
  "--f-bg": "#0a0a0a",
  "--f-card": "rgba(255,255,255,0.035)",
  "--f-edge": "rgba(255,255,255,0.10)",
  "--f-fg": "#ffffff",
  "--f-mute": "rgba(255,255,255,0.56)",
  "--f-dim": "rgba(255,255,255,0.10)",
  "--f-faint": "rgba(255,255,255,0.30)",
  "--f-surface": "#161616",
  "--f-pop": "#ffffff",
  "--f-pop-fg": "#14161c",
  "--f-sky": "#8db2f2",
  "--f-sky-text": "#b6cdf5",
  "--f-ember": "#ff6a1f",
  "--f-ember-text": "#ffb184",
  "--f-go": "#3ddc97",
  "--f-soon-bg": "rgba(141,178,242,0.15)",
  "--f-soon-fg": "#8db2f2",
  "--f-stage": "radial-gradient(70% 80% at 50% 0%, rgba(255,255,255,0.07), transparent)",
  "--f-glow": "radial-gradient(45% 40% at 100% 100%, rgba(255,106,31,0.14), transparent), radial-gradient(40% 35% at 0% 0%, rgba(126,163,228,0.14), transparent)",
} as CSSProperties;

/* ---------- Card shell ---------- */
function Card({ className = "", title, body, soon, children }: {
  className?: string; title: string; body: string; soon?: boolean; children: ReactNode;
}) {
  return (
    <article className={`group f-card flex flex-col overflow-hidden rounded-3xl transition-colors duration-300 hover:border-white/20 ${className}`}>
      <div className="f-stage relative h-[270px] border-b" style={{ borderColor: "var(--f-edge)" }}>
        {children}
      </div>
      <div className="p-6 sm:p-7">
        <div className="flex items-center gap-3">
          <h3 className="f-fg text-lg font-medium tracking-tight">{title}</h3>
          {soon && (
            <span className="rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: "var(--f-soon-bg)", color: "var(--f-soon-fg)" }}>
              Coming soon
            </span>
          )}
        </div>
        <p className="f-mute mt-1.5 text-[15px] leading-relaxed">{body}</p>
      </div>
    </article>
  );
}

/* ---------- 1. Languages: a bubble that changes language ---------- */
const langs = [
  { id: "en", label: "English", text: "Ready to start?" },
  { id: "hi", label: "हिन्दी", text: "शुरू करें?" },
  { id: "hing", label: "Hinglish", text: "Shuru karein?" },
];

function LanguageVisual() {
  const [i, setI] = useState(2);
  const bars = Array.from({ length: 43 }, (_, k) => {
    const t = Math.abs(k / 42 - 0.5);
    return 10 + Math.round(Math.abs(Math.sin(k * 0.85)) * 54 * (1 - t * 1.5));
  });
  return (
    <div className="flex size-full flex-col items-center justify-center gap-8 px-5">
      <div className="relative flex w-full justify-center py-3">
        <div className="absolute inset-x-2 inset-y-0 flex items-center justify-between" aria-hidden="true">
          {bars.map((h, k) => (
            <span
              key={k}
              className="w-[3px] rounded-full"
              style={{
                height: h,
                background: k < 21 ? "var(--f-sky)" : k === 21 ? "var(--f-fg)" : "var(--f-ember)",
                opacity: k === 21 ? 0.7 : 0.6,
              }}
            />
          ))}
        </div>
        <p
          key={langs[i].id}
          className="line-in f-pop relative rounded-2xl px-7 py-4 font-serif text-[2rem] leading-none shadow-[0_20px_40px_-16px_rgba(0,0,0,0.45)]"
        >
          {langs[i].text}
        </p>
      </div>
      <div className="f-dim-bg inline-flex rounded-full p-1" role="group" aria-label="Candidate’s language">
        {langs.map((l, k) => (
          <button
            key={l.id}
            onClick={() => setI(k)}
            aria-pressed={i === k}
            className={`h-8 rounded-full px-4 text-sm transition-colors ${i === k ? "f-pop" : "f-mute-h"}`}
          >
            {l.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 2. Follow-ups: an answer branches deeper or simpler ---------- */
function FollowUpVisual() {
  return (
    <svg viewBox="0 0 400 260" className="size-full" role="img" aria-label="An answer branches into a deeper follow-up or a simpler one">
      <g fill="none" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 6" className="dash-flow">
        <path d="M84 130C132 130 132 70 180 70" stroke="var(--f-ember)" />
        <path d="M84 130C132 130 132 190 180 190" stroke="var(--f-sky)" />
        <path d="M200 70C250 70 250 40 313 40" stroke="var(--f-ember)" />
        <path d="M200 70C250 70 250 100 313 100" stroke="var(--f-ember)" />
        <path d="M200 190H313" stroke="var(--f-sky)" />
      </g>
      <circle cx="66" cy="130" r="26" fill="var(--f-dim)" />
      <circle cx="66" cy="130" r="17" fill="var(--f-dim)" stroke="var(--f-faint)" />
      <circle cx="66" cy="130" r="6" fill="var(--f-fg)" />
      <circle cx="190" cy="70" r="22" fill="var(--f-ember)" fillOpacity=".16" />
      <circle cx="190" cy="70" r="10" fill="var(--f-ember)" />
      <circle cx="190" cy="190" r="22" fill="var(--f-sky)" fillOpacity=".16" />
      <circle cx="190" cy="190" r="10" fill="var(--f-sky)" />
      {[40, 100].map((y) => (
        <circle key={y} cx="320" cy={y} r="7" fill="var(--f-ember)" fillOpacity=".85" />
      ))}
      <circle cx="320" cy="190" r="7" fill="var(--f-sky)" fillOpacity=".85" />
      <g fontSize="12" textAnchor="middle">
        <text x="66" y="172" fill="var(--f-mute)">Answer</text>
        <text x="190" y="40" fill="var(--f-ember-text)">Deeper</text>
        <text x="190" y="228" fill="var(--f-sky-text)">Simpler</text>
      </g>
    </svg>
  );
}

/* ---------- 3. Outcomes: thoughtful icons + hover spread & routing flow ---------- */
function OutcomeVisual() {
  const pills = [
    {
      x: 8,
      y: 20,
      w: 138,
      icon: "calendar-clock" as const,
      color: "var(--f-mute)",
      label: "Busy",
      sub: "Call back 6 PM",
      hoverClass: "group-hover:-translate-x-1.5 group-hover:-translate-y-1",
    },
    {
      x: 158,
      y: 20,
      w: 146,
      icon: "thumbs-down" as const,
      color: "var(--f-mute)",
      label: "Not interested",
      sub: "Closed politely",
      hoverClass: "group-hover:translate-x-1.5 group-hover:-translate-y-1",
    },
    {
      x: 84,
      y: 202,
      w: 144,
      icon: "user-round-x" as const,
      color: "var(--f-mute)",
      label: "Wrong number",
      sub: "Flagged for HR",
      hoverClass: "group-hover:translate-y-1.5",
    },
  ];

  return (
    <svg
      viewBox="0 0 312 270"
      className="size-full"
      role="img"
      aria-label="One call at the centre routing to busy callback, polite decline, or wrong number"
    >
      <circle cx="156" cy="130" r="72" fill="none" stroke="var(--f-edge)" strokeDasharray="2 5" />
      <circle cx="156" cy="130" r="46" fill="none" stroke="var(--f-edge)" />

      {/* Connectors flow outward on card hover */}
      <g fill="none" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 6" className="hover-dash-flow">
        <path d="M134 110C114 96 90 90 80 64" stroke="var(--f-sky)" />
        <path d="M178 110C198 96 222 90 232 64" stroke="var(--f-faint)" />
        <path d="M156 158V202" stroke="var(--f-ember)" />
      </g>

      {/* Center hub */}
      <circle
        cx="156"
        cy="130"
        r="27"
        fill="var(--f-pop)"
        className="transition-transform duration-300 ease-out group-hover:scale-105"
        style={{ transformOrigin: "156px 130px" }}
      />
      <SvgIcon name="phone" x={144} y={118} size={24} color="var(--f-pop-fg)" />

      {pills.map((p) => (
        <g
          key={p.label}
          transform={`translate(${p.x} ${p.y})`}
        >
          <g className={`transition-transform duration-500 ease-out ${p.hoverClass}`}>
            <rect width={p.w} height="44" rx="22" fill="var(--f-surface)" stroke="var(--f-edge)" />
            <circle cx="22" cy="22" r="14" fill={p.color} fillOpacity=".18" />
            <SvgIcon name={p.icon} x={14} y={14} size={16} color={p.color} />
            <text x="43" y="19" fontSize="11.5" fontWeight="600" fill="var(--f-fg)">{p.label}</text>
            <text x="43" y="33" fontSize="10" fill="var(--f-mute)">{p.sub}</text>
            <g
              className="transition-transform duration-300 ease-out group-hover:scale-110"
              style={{ transformOrigin: `${p.w - 4}px 5px` }}
            >
              <circle cx={p.w - 4} cy="5" r="8" fill="var(--f-go)" />
              <SvgIcon name="check" x={p.w - 9} y={0} size={10} color="var(--f-bg)" />
            </g>
          </g>
        </g>
      ))}
    </svg>
  );
}

/* ---------- 4. Dropped call: animates break-to-resume handoff on hover ---------- */
function DroppedCallVisual() {
  const xs = [44, 100, 156, 212];
  const tick = "M-3.4 .3L-1 2.7 3.5-2.6";
  return (
    <svg viewBox="0 0 280 270" className="size-full" role="img" aria-label="A first call is cut off after question 2; the callback resumes at question 3">
      <g transform="translate(0 12)">
        {/* Call 1 */}
        <text x="20" y="58" fontSize="11" fill="var(--f-mute)">Call 1</text>
        <g fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="var(--f-sky)">
          <path d="M44 96H100" />
          <path d="M100 96H120L126 85L134 107L140 96" />
        </g>
        <path d="M163 96H205" stroke="var(--f-faint)" strokeWidth="1.5" strokeDasharray="2 5" strokeLinecap="round" />
        {xs.map((x, i) =>
          i < 2 ? (
            <g key={x} transform={`translate(${x} 96)`}>
              <circle r="9" fill="var(--f-sky)" />
              <path d={tick} fill="none" stroke="var(--f-bg)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ) : (
            <circle key={x} cx={x} cy="96" r="7" fill="none" stroke="var(--f-faint)" strokeWidth="1.5" />
          ),
        )}
        <text x="124" y="128" fontSize="10.5" textAnchor="end" fill="var(--f-mute)">Dropped</text>

        {/* Connector from the break to Q3 — flows on hover */}
        <path
          d="M133 110C133 128 156 124 156 140"
          fill="none"
          stroke="var(--f-ember)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="3 5"
          className="hover-dash-flow"
        />

        {/* Callback */}
        <text x="20" y="156" fontSize="11" fill="var(--f-mute)">Callback</text>
        <path d="M44 194H100" stroke="var(--f-sky)" strokeOpacity=".4" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M108 194H146"
          fill="none"
          stroke="var(--f-ember)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="3 5"
          className="hover-dash-flow"
        />
        <path
          d="M166 194H205"
          stroke="var(--f-ember)"
          strokeWidth="1.8"
          strokeDasharray="3 4"
          strokeLinecap="round"
          className="hover-dash-flow opacity-40 transition-opacity duration-500 group-hover:opacity-100"
        />
        {[44, 100].map((x) => (
          <g key={x} transform={`translate(${x} 194)`} opacity=".4">
            <circle r="9" fill="var(--f-sky)" />
            <path d={tick} fill="none" stroke="var(--f-bg)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}

        {/* Q3 pulse activates on hover */}
        <circle
          cx="156"
          cy="194"
          r="13"
          fill="none"
          stroke="var(--f-ember)"
          strokeWidth="1.5"
          opacity="0.35"
          className="hover-ring-pulse"
        />
        <circle cx="156" cy="194" r="16" fill="var(--f-ember)" fillOpacity=".16" />
        <circle
          cx="156"
          cy="194"
          r="9"
          fill="var(--f-ember)"
          className="transition-transform duration-300 ease-out group-hover:scale-110"
          style={{ transformOrigin: "156px 194px" }}
        />
        <circle cx="156" cy="194" r="3" fill="#fff" />

        <circle
          cx="212"
          cy="194"
          r="7"
          fill="none"
          stroke="var(--f-ember)"
          strokeWidth="1.6"
          strokeDasharray="2 3"
          className="opacity-45 transition-opacity duration-500 group-hover:opacity-100"
        />

        <g fontSize="10.5" textAnchor="middle" fill="var(--f-mute)">
          {xs.map((x, i) => (
            <text key={x} x={x} y="222">{`Q${i + 1}`}</text>
          ))}
        </g>

        {/* Resume tag */}
        <g transform="translate(156 152)">
          <rect x="-31" y="-12" width="62" height="22" rx="11" fill="var(--f-ember)" />
          <path d="M-4 10L0 15L4 10Z" fill="var(--f-ember)" />
          <text x="0" y="3" fontSize="10.5" fontWeight="600" textAnchor="middle" fill="#fff">Resumes</text>
        </g>
      </g>
    </svg>
  );
}

/* ---------- 5. Live monitoring: a mixing console, one channel per call ---------- */
function LiveVisual() {
  const channels = [
    { n: "AM", lang: "Hindi", delay: "0s" },
    { n: "SK", lang: "English", delay: "-0.9s" },
    { n: "RP", lang: "Hinglish", delay: "-1.6s", on: true },
    { n: "NJ", lang: "English", delay: "-0.4s" },
  ];
  return (
    <div className="flex size-full flex-col items-center justify-center gap-5 px-3">
      <span className="f-dim-bg f-mute inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs">
        <span className="live-dot-hover size-1.5 rounded-full bg-ember" />
        4 calls live
      </span>
      <div className="flex items-stretch gap-2">
        {channels.map((c) => (
          <div
            key={c.n}
            className={`relative flex w-[50px] flex-col items-center gap-2.5 rounded-2xl px-1 pb-3 pt-3.5 ${c.on ? "" : "f-surface"}`}
            style={c.on ? { background: "color-mix(in srgb, var(--f-sky) 14%, transparent)", boxShadow: "0 0 0 1.5px var(--f-sky)" } : { boxShadow: "0 0 0 1px var(--f-edge)" }}
          >
            {c.on && (
              <span
                className="absolute -top-3 left-1/2 grid size-6 -translate-x-1/2 place-items-center rounded-full"
                style={{ background: "var(--f-sky)", color: "var(--f-bg)" }}
                title="Listening in"
              >
                <Icon name="headphones" className="size-3.5" />
              </span>
            )}
            <span className="f-dim-bg f-fg grid size-8 place-items-center rounded-full text-[11px] font-medium">{c.n}</span>
            <div className="led-mask h-[104px] w-3.5 overflow-hidden rounded-sm" aria-hidden="true">
              <div
                className="meter-hover size-full"
                style={{
                  animationDelay: c.delay,
                  background: c.on
                    ? "var(--f-sky)"
                    : "linear-gradient(to top, var(--f-sky) 0%, var(--f-sky) 45%, var(--f-ember) 100%)",
                }}
              />
            </div>
            <span className="f-mute text-[10px]">{c.lang}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CapabilitiesSection() {
  return (
    <section
      id="features"
      className="relative w-full overflow-hidden py-24 sm:py-32"
      style={{ ...darkVars, backgroundColor: "var(--f-bg)" }}
      aria-labelledby="features-title"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: "var(--f-glow)" }}
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="features-title" className="display f-fg text-[clamp(2.2rem,4.6vw,3.8rem)]">
            Calls that sound like a recruiter, not a script.
          </h2>
        </div>

        <div className="mt-14 grid gap-4 lg:mt-20 lg:grid-cols-6">
          <Card className="lg:col-span-3" title="Speaks their language" body="English, Hindi and Hinglish, switching mid-call.">
            <LanguageVisual />
          </Card>
          <Card className="lg:col-span-3" title="Follows up like a human" body="Strong answer? It goes deeper. Shaky? It simplifies.">
            <FollowUpVisual />
          </Card>
          <Card className="lg:col-span-2" title="Handles every outcome" body="Busy, wrong number or not interested. All logged.">
            <OutcomeVisual />
          </Card>
          <Card className="lg:col-span-2" title="Resumes dropped calls" body="Calls back and continues where it stopped.">
            <DroppedCallVisual />
          </Card>
          <Card className="lg:col-span-2" title="Watch calls live" body="See every active call without joining.">
            <LiveVisual />
          </Card>
        </div>
      </div>
    </section>
  );
}
