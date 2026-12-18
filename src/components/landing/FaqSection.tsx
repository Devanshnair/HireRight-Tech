"use client";

import { useState } from "react";

const faqs = [
  {
    q: "Do candidates know it’s an AI?",
    a: "Yes. Every call opens by saying it’s an automated assistant calling for your hiring team.",
  },
  {
    q: "Which languages does it speak?",
    a: "English, Hindi and Hinglish. It switches whenever the candidate does.",
  },
  {
    q: "What if someone is busy, or it’s the wrong number?",
    a: "Busy candidates get a callback slot. Wrong numbers and uninterested applicants get a polite close, and it’s logged.",
  },
  {
    q: "Where do the questions come from?",
    a: "Each candidate’s own CV. Three to five questions, with follow-ups based on their answers.",
  },
  {
    q: "Who decides who moves forward?",
    a: "You do. The report recommends, and the transcript and recording let you check.",
  },
];

export function FaqSection() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="mx-auto max-w-[1400px] px-5 pb-24 sm:px-8 sm:pb-32" aria-labelledby="faq-title">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <div>
          <h2 id="faq-title" className="display text-[clamp(2.2rem,4vw,3.3rem)]">
            Common questions.
          </h2>
        </div>

        <ul className="space-y-3">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <li key={f.q} className="rounded-2xl bg-fog">
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-6 px-5 py-5 text-left text-[15px] font-medium sm:px-6"
                  >
                    {f.q}
                    <svg
                      viewBox="0 0 16 16"
                      className={`size-4 shrink-0 text-mute transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}
                      fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"
                    >
                      <path d="M8 2v12M2 8h12" />
                    </svg>
                  </button>
                </h3>
                <div
                  id={`faq-${i}`}
                  role="region"
                  className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                >
                  <div className="overflow-hidden">
                    <p className="px-5 pb-5 text-[15px] leading-relaxed text-mute sm:px-6">{f.a}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
