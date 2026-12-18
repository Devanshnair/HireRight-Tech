"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { CandidateProfile, ParsedResumeResult } from "@/types/candidate";

interface CandidateFormProps {
  onCreated: (candidate: CandidateProfile) => void;
}

const PRESETS = [
  {
    label: "T1 · Partial English",
    phoneNumber: "+919867705221",
    name: "Aarav Verma",
    college: "",
    graduationYear: "",
    city: "Bengaluru",
    noticePeriod: "",
    skills: "Node.js, PostgreSQL, Redis, Kafka",
    resumeSummary:
      "Backend SDE with 2 years experience building event-driven microservices in Node.js and PostgreSQL, including a Kafka order-processing pipeline.",
  },
  {
    label: "T2 · Partial Hindi",
    phoneNumber: "+919867705221",
    name: "Priya Sharma",
    college: "NIT Jaipur",
    graduationYear: "2024",
    city: "",
    noticePeriod: "",
    skills: "React, TypeScript, Express, MongoDB",
    resumeSummary:
      "Full-stack SDE who built a real-time inventory dashboard using React, TypeScript, and MongoDB.",
  },
  {
    label: "T3 · Minimal Metadata",
    phoneNumber: "+919867705221",
    name: "",
    college: "",
    graduationYear: "",
    city: "",
    noticePeriod: "",
    skills: "",
    resumeSummary: "",
  },
];

export function CandidateForm({ onCreated }: CandidateFormProps) {
  const [phoneNumber, setPhoneNumber] = useState("+919867705221");
  const [name, setName] = useState("");
  const [college, setCollege] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [city, setCity] = useState("");
  const [noticePeriod, setNoticePeriod] = useState("");
  const [skills, setSkills] = useState("");
  const [resumeSummary, setResumeSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parseNotice, setParseNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleResumeUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsing(true);
    setParseNotice(null);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/candidates/parse-resume", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        status?: string;
        data?: ParsedResumeResult;
        message?: string;
      };

      if (!res.ok || !json.data) {
        throw new Error(json.message ?? "Could not parse resume file.");
      }

      const parsed = json.data;
      if (parsed.phoneNumber) setPhoneNumber(parsed.phoneNumber);
      if (parsed.name) setName(parsed.name);
      if (parsed.college) setCollege(parsed.college);
      if (parsed.graduationYear) setGraduationYear(String(parsed.graduationYear));
      if (parsed.city) setCity(parsed.city);
      if (parsed.skills.length > 0) setSkills(parsed.skills.join(", "));
      if (parsed.resumeSummary) setResumeSummary(parsed.resumeSummary);

      const sourceLabel = parsed.extractionSource === "llm" ? "CallKaro LLM" : "Local parser";
      setParseNotice(`Extracted from ${file.name} (${sourceLabel}). Review or clear fields before saving.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse resume.");
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function applyPreset(p: (typeof PRESETS)[number]) {
    setPhoneNumber(p.phoneNumber);
    setName(p.name);
    setCollege(p.college);
    setGraduationYear(p.graduationYear);
    setCity(p.city);
    setNoticePeriod(p.noticePeriod);
    setSkills(p.skills);
    setResumeSummary(p.resumeSummary);
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const parsedYear = graduationYear.trim()
        ? Number(graduationYear.trim())
        : undefined;
      if (parsedYear !== undefined && (Number.isNaN(parsedYear) || parsedYear < 1990 || parsedYear > 2035)) {
        throw new Error("Graduation year must be between 1990 and 2035.");
      }

      const res = await fetch("/api/candidates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: phoneNumber.trim(),
          name: name.trim() || undefined,
          college: college.trim() || undefined,
          graduationYear: parsedYear,
          city: city.trim() || undefined,
          noticePeriod: noticePeriod.trim() || undefined,
          skills: skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          resumeSummary: resumeSummary.trim() || undefined,
        }),
      });

      const json = (await res.json()) as {
        status: string;
        data?: CandidateProfile;
        message?: string;
      };

      if (!res.ok || !json.data) {
        throw new Error(json.message ?? "Failed to create candidate");
      }

      onCreated(json.data);
      setName("");
      setCollege("");
      setGraduationYear("");
      setCity("");
      setNoticePeriod("");
      setSkills("");
      setResumeSummary("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save candidate");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-mute/60 focus:border-ink focus:outline-none";

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-line bg-fog p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-ink">
            Add SDE Applicant
          </h2>
          <p className="mt-1 text-xs text-mute">
            Leave unknown fields blank. The AI confirms present fields and asks only what is missing.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-dashed border-line bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-ink">Upload CV / Resume (PDF, TXT, MD)</p>
            <p className="mt-0.5 text-[11px] text-mute">
              Auto-fills name, college, graduation year, city, skills, and project summary.
            </p>
          </div>
          <label className="inline-flex h-9 cursor-pointer items-center rounded-full border border-line bg-fog px-4 text-xs font-medium text-ink transition-colors hover:border-ink">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              onChange={handleResumeUpload}
              disabled={parsing || submitting}
              className="sr-only"
            />
            {parsing ? "Parsing CV..." : "Choose resume file"}
          </label>
        </div>
        {parseNotice && (
          <p className="mt-2.5 text-xs font-medium text-go">{parseNotice}</p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => applyPreset(p)}
            className="rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-ink"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-ink">
            Phone Number <span className="text-ember-deep">*</span>
          </label>
          <input
            type="tel"
            required
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="+919867705221"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink">Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aarav Verma"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink">College</label>
          <input
            type="text"
            value={college}
            onChange={(e) => setCollege(e.target.value)}
            placeholder="NIT Warangal"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink">
            Graduation Year
          </label>
          <input
            type="number"
            min={1990}
            max={2035}
            value={graduationYear}
            onChange={(e) => setGraduationYear(e.target.value)}
            placeholder="2024"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink">City</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Bengaluru"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink">
            Notice Period
          </label>
          <input
            type="text"
            value={noticePeriod}
            onChange={(e) => setNoticePeriod(e.target.value)}
            placeholder="Immediate / 30 days"
            className={inputClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-ink">
            Skills (comma-separated)
          </label>
          <input
            type="text"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder="TypeScript, Node.js, PostgreSQL, Redis"
            className={inputClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-ink">
            CV / Resume Summary (anchors Q1)
          </label>
          <textarea
            rows={3}
            value={resumeSummary}
            onChange={(e) => setResumeSummary(e.target.value)}
            placeholder="Key projects, backend/frontend experience, or systems built..."
            className={inputClass}
          />
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-xl bg-ember/10 px-3.5 py-2.5 text-xs font-medium text-ember-deep">
          {error}
        </p>
      )}

      <div className="mt-5 flex items-center justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-medium text-white transition-colors hover:bg-ember-deep disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Add to screening queue"}
        </button>
      </div>
    </form>
  );
}
