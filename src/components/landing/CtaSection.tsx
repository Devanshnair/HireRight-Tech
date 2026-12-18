import Link from "next/link";

/* Flowing contour lines, echoing the sound wave. Generated once, no runtime cost. */
const lines = Array.from({ length: 22 }, (_, i) => {
  const y = 30 + i * 16;
  const a = 24 + (i % 7) * 4;
  return {
    d: `M-20 ${y} C 220 ${y - a}, 380 ${y + a}, 640 ${y} S 1060 ${y - a}, 1220 ${y + a / 2}`,
    o: 0.14 + (i % 5) * 0.045,
  };
});

export function CtaSection() {
  return (
    <section className="px-3 pb-4 sm:px-4" aria-labelledby="cta-title">
      <div className="hero-sky relative mx-auto max-w-[1400px] overflow-hidden rounded-[28px] px-5 py-24 text-center sm:rounded-[36px] sm:py-32">
        <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" fill="none" aria-hidden="true">
          {lines.map((l, i) => (
            <path key={i} d={l.d} stroke="#fff" strokeOpacity={l.o} strokeWidth="1" />
          ))}
        </svg>

        <div className="relative">
          <h2 id="cta-title" className="display mx-auto max-w-2xl text-[clamp(2.4rem,5.4vw,4.4rem)] text-ink">
            Ready to screen your next 100 applicants?
          </h2>
          <p className="mx-auto mt-5 max-w-md text-ink/70 sm:text-lg">Add candidates and HireRight starts calling.</p>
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
        </div>
      </div>
    </section>
  );
}
