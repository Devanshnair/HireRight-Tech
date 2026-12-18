import Link from "next/link";
import { Icon } from "@/components/landing/icons";

const rubric = [
  { name: "Fundamentals", score: 4 },
  { name: "Problem solving", score: 4 },
  { name: "System design", score: 3 },
  { name: "Communication", score: 5 },
  { name: "Ownership", score: 4 },
];

/* Radar chart geometry, computed once on the server */
const CX = 200, CY = 150, R = 86;
const axes = rubric.map((r, i) => {
  const a = ((-90 + i * 72) * Math.PI) / 180;
  return { ...r, cos: Math.cos(a), sin: Math.sin(a) };
});
const pt = (f: number, a: (typeof axes)[number]) =>
  `${(CX + a.cos * R * f).toFixed(1)},${(CY + a.sin * R * f).toFixed(1)}`;
const ringPoints = (f: number) => axes.map((a) => pt(f, a)).join(" ");
const dataPoints = axes.map((a) => pt(a.score / 5, a)).join(" ");

function Radar() {
  return (
    <svg viewBox="0 0 400 300" className="mx-auto w-full max-w-[380px]" role="img" aria-label="Rubric radar: fundamentals 4, problem solving 4, system design 3, communication 5, ownership 4 out of 5">
      {[0.2, 0.4, 0.6, 0.8, 1].map((f) => (
        <polygon key={f} points={ringPoints(f)} fill="none" stroke="#e7e7e4" />
      ))}
      {axes.map((a) => (
        <line key={a.name} x1={CX} y1={CY} x2={CX + a.cos * R} y2={CY + a.sin * R} stroke="#e7e7e4" />
      ))}
      <polygon points={dataPoints} fill="#ff6a1f" fillOpacity=".16" stroke="#ff6a1f" strokeWidth="1.8" strokeLinejoin="round" />
      {axes.map((a) => {
        const [x, y] = pt(a.score / 5, a).split(",");
        return <circle key={a.name} cx={x} cy={y} r="4" fill="#fff" stroke="#ff6a1f" strokeWidth="2" />;
      })}
      {axes.map((a) => {
        const lx = CX + a.cos * (R + 18);
        const ly = CY + a.sin * (R + 18) + (a.sin > 0.5 ? 10 : a.sin < -0.5 ? -2 : 4);
        const anchor = a.cos > 0.3 ? "start" : a.cos < -0.3 ? "end" : "middle";
        return (
          <text key={a.name} x={lx} y={ly} fontSize="12" fill="#6a6e78" textAnchor={anchor}>
            {a.name}
          </text>
        );
      })}
    </svg>
  );
}

/* One waveform, coloured by call segment: setup, Q1, Q2 */
const wave = [8, 14, 10, 18, 12, 20, 9, 16, 22, 14, 26, 18, 30, 20, 14, 28, 34, 22, 16, 30, 24, 12, 20, 32, 26, 18, 10, 22, 28, 16, 12, 24, 30, 20, 14, 18, 26, 12, 8, 14];
const tone = (i: number) => (i < 10 ? "bg-ink/20" : i < 26 ? "bg-go" : "bg-ember");

export function SampleReportSection() {
  return (
    <section id="preview" className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8 sm:py-32" aria-labelledby="report-title">
      <div className="mx-auto max-w-2xl text-center">
        <h2 id="report-title" className="display text-[clamp(2.2rem,4.6vw,3.8rem)]">
          Shortlist from one page, not hours of calls.
        </h2>
        <p className="lede mt-5 text-mute sm:text-lg">Every score links back to what the candidate said.</p>
        <Link
          href="/reports"
          className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-7 text-sm font-medium text-white transition-colors hover:bg-ember-deep"
        >
          Open reports
        </Link>
      </div>

      <div className="mt-14 rounded-[32px] bg-fog bg-[radial-gradient(60%_55%_at_88%_0%,rgba(126,163,228,0.30),transparent),radial-gradient(50%_55%_at_8%_100%,rgba(255,106,31,0.16),transparent)] p-4 sm:p-10 lg:mt-20 lg:p-14">
        <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-0">
          {/* Main report */}
          <figure className="rounded-3xl bg-white p-6 shadow-[0_30px_70px_-34px_rgba(20,22,28,0.4)] ring-1 ring-line sm:p-8 lg:col-span-8">
            <figcaption className="flex items-center gap-3.5">
              <span className="flex size-11 items-center justify-center rounded-full bg-ink text-sm font-medium text-white">AM</span>
              <div>
                <p className="font-medium leading-tight tracking-tight">Aarav Mehta</p>
                <p className="mt-0.5 text-sm text-mute">SDE-2, Backend</p>
              </div>
            </figcaption>

            <div className="mt-6 grid items-center gap-6 sm:grid-cols-[1.15fr_1fr]">
              <Radar />
              <div className="text-center sm:text-left">
                <p className="font-serif text-7xl leading-none">
                  4.0<span className="text-2xl text-mute"> / 5</span>
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-go/10 py-1.5 pl-2.5 pr-4 text-sm font-medium text-go">
                  <Icon name="check" className="size-4" />
                  Shortlist
                </span>
                <ul className="mt-6 flex flex-wrap justify-center gap-2 sm:justify-start">
                  {["NIT Warangal", "Pune", "30-day notice"].map((c) => (
                    <li key={c} className="rounded-full bg-fog px-3 py-1.5 text-xs text-ink/80">{c}</li>
                  ))}
                </ul>
              </div>
            </div>
          </figure>

          {/* Floating evidence */}
          <div className="grid gap-4 lg:col-span-4 lg:-ml-14 lg:mt-24">
            <div className="rounded-2xl bg-white p-5 shadow-[0_24px_50px_-28px_rgba(20,22,28,0.45)] ring-1 ring-line">
              <div className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink text-white">
                  <Icon name="play" className="size-3.5" />
                </span>
                <div className="flex h-9 flex-1 items-center justify-between" aria-hidden="true">
                  {wave.map((h, i) => (
                    <span key={i} className={`w-[3px] rounded-full ${tone(i)}`} style={{ height: h }} />
                  ))}
                </div>
                <span className="text-xs tabular-nums text-mute">11:42</span>
              </div>
              <div className="mt-3 flex pl-12 text-[11px] text-mute">
                <span className="basis-[25%]">Setup</span>
                <span className="basis-[40%] text-go">Q1 · Strong</span>
                <span className="basis-[35%] text-ember-deep">Q2 · Partial</span>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-[0_24px_50px_-28px_rgba(20,22,28,0.45)] ring-1 ring-line">
              <p className="text-xs text-mute">Evidence · 04:12</p>
              <p className="mt-2 text-[15px] leading-relaxed">
                “Pehle <mark className="rounded bg-go/15 px-1 text-ink">partition-wise lag check karunga</mark>, phir rebalance dekhunga.”
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-go/10 px-3 py-1 text-xs font-medium text-go">
                <Icon name="check" className="size-3.5" />
                Fundamentals 4/5
              </span>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-mute">Sample data</p>
    </section>
  );
}
