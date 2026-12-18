# HireRight Tech — Implementation Roadmap

Execution plan for building, testing, and submitting the HireRight Tech SDE Screening Voice Agent on CallKaro AI, followed by the Phase 2 Next.js platform.

- **Submission Target:** `hiring@callkaro.ai`
- **Deliverables:** 2 test call recordings (1 Hindi, 1 English), CallKaro account email, exact agent name
- **Verified Test Phone:** `+919867705221`

---

## Phase 1 — CallKaro Voice Agent (Assignment Core)

### Milestone 1.1: Account & Audio Stack Setup
- [ ] Confirm account credits (2,000 signup credits) and Usage-Based pricing under **Dashboard → Billing**.
- [ ] Confirm `+919867705221` shows **Verified** under **Settings → Verified Phone Numbers**.
- [ ] Check the dashboard **Test Call** modal to confirm how mock `metadata` fields are passed during test calls.

### Milestone 1.2: Agent Architecture & Flow
Build the Voice Agent in **Mode 4 (Pathway)** (with **Mode 2: Advanced** as fallback if node transitions add noticeable lag).

```text
[intro_confirm_and_basics] (Start)
   └── Basics confirmed & ready ──> [technical_screening]
                                       └── 3-5 Qs done ──> [close_and_notify] ──> end_call

Global Nodes (reachable anytime):
   ├── [handle_busy_callback]   ──> Ask callback time ──> Polite exit ──> end_call
   ├── [handle_wrong_number]    ──> Apologize, stop interview ──> end_call
   └── [handle_not_interested]  ──> Thank & respect decision ──> end_call
```

**Configuration Targets:**
- [ ] **LLM:** `callkaro/arjuna-2.5` (Temp `0.35`) + Secondary fallback LLM.
- [ ] **Voice:** ElevenLabs (Hindi/English multilingual, Breaktime ON); benchmark Sarvam if accent tuning is needed.
- [ ] **Transcriber:** Benchmark **Soniox** (`en` + `hi` + SDE Keywords) vs. **Sarvam** on `+919867705221`.
- [ ] **Language & Audio:** `Language Switching: ON` (`English`, `Hindi`, Min Words `2`, Lock-in `15s`, `V1: OFF`), `Noise Cancellation: ON` (`Callkaro`, `1.0`), `Silence Duration` `~900–1100ms`, `Preemptive Synthesis: ON`.
- [ ] **Guardrails:** Keep `Required` OFF on in-node Extract Variables; set `No Message` on normal node transitions; no emojis, special chars, or `->` in prompts.

### Milestone 1.3: Interview & Extraction Logic
- [ ] **Confirm & Basics:** Introduce as HireRight Tech's AI interviewer, read back only non-empty `{{metadata.*}}` values, and collect missing items among `college`, `graduation_year`, `city`, and `notice_period`. If any item is skipped in their first reply, ask **once specifically** for the remaining field(s), then move on (never nag or loop).
- [ ] **CV-First Technical Screening (3–5 Qs):**
  - **Q1:** Anchor on `{{metadata.resume_summary}}` / `{{metadata.skills}}` or ask the candidate to walk through their engineering journey and a recent project. If their answer does not surface a clear primary tech stack or project role, ask **one specific clarifying follow-up** before moving to Q2.
  - **Q2–Q4:** Follow up dynamically on architecture, API/DB choices, edge cases, and complexity based on what they shared.
  - **Fallbacks:** Use real-world engineering prompts (debugging a tricky bug, diagnosing slow production APIs, handling failures/consistency) whenever no project hook applies or Q1 remains brief.
- [ ] **Closing:** State HR will reach out if shortlisted for Round 2 (never promise a job or outcome) and trigger `end_call`.
- [ ] **Post-Call Schema (`callkaro/krishna-2.5`):** Configure all 16 HR shortlisting variables (`call_outcome`, confirmed basics, `preferred_language`, `callback_time`, `primary_tech_stack`, `technical_qa_summary`, `dsa_score`, `backend_cs_score`, `communication_score`, `overall_rating`, `shortlist_recommendation`, `hr_shortlist_notes`), Conversion Reason, and Drop-off Reasons.

### Milestone 1.4: Validation & Submission
- [ ] Run browser **Test UI Call** and real phone **Test Calls** on `+919867705221` across all 7 scenarios:
  1. English happy path (partial metadata)
  2. Hindi/Hinglish happy path (different partial metadata)
  3. All metadata empty
  4. Busy applicant (callback time captured)
  5. Wrong number
  6. Not interested
  7. Mid-call language switch + 1.5s thinking pause
- [ ] Audit transcripts, recordings, and extracted post-call fields in **Call History**; tune and **Publish** the final version.
- [ ] Record/download 2 clean final calls (**1 Hindi**, **1 English**) and email `hiring@callkaro.ai` with recordings, account email, and exact agent name.

---

## Phase 2 — Full-Stack Next.js Platform & Stretch Features

### Milestone 2.1: Backend Setup & Wiring
- [x] Install dependencies (`npm install`, including `unpdf`) and verify `npm run typecheck`.
- [ ] Configure `.env.local` (`CALLKARO_API_KEY`, `CALLKARO_AGENT_ID`, `CALLKARO_WEBHOOK_SECRET`, `CALLKARO_LLM_API_KEY`) and inspect `/api/health`.
- [ ] Expose `/api/webhooks/callkaro` (via ngrok/deployed URL) and bind it in CallKaro's agent Webhook settings.

### Milestone 2.2: Frontend UI & Ingestion
- [x] **Landing Page:** Built modular landing components (`src/app/page.tsx` + `src/components/landing/*`).
- [x] **Candidate & Resume Intake UI:** Candidate CRUD (`/candidates`, `/candidates/[id]`), server-side PDF/TXT/MD resume parser (`POST /api/candidates/parse-resume`), and outbound call trigger (`POST /api/calls/trigger`).
- [x] **HR Reports UI & CSV Export:** Candidate filterable shortlist table (`/reports`), single-screen `HrScreeningReport` view (`/reports/[callSid]`), and 1-click CSV download (`/api/reports/export`).

### Milestone 2.3: Phase 2 Stretch Features
- [x] **Dropped-Call Context Recovery:** Detects `dropped_mid_call` in `call_ended` ingestion, supports optional automatic outbound retry (`autoResumeOnDrop`, 20s callback delay) plus manual resume (`POST /api/calls/[id]/resume`) and Web-Interview context resume, plus a Local Webhook Simulator for dev verification without ngrok.
- [x] **Live Call Monitor & Streaming Transcript:** Wired `/api/calls/[id]/stream` (SSE) for real-time call lifecycle status, live transcript chunks, and instant report arrival, plus Live Web-Interview mode (`POST /api/interview/start`, `/turn`, `/complete`) streaming `callkaro/arjuna-2.5` tokens with browser Web Speech API dictation and TTS playback.

---

## Phase 3 — Planned Future Enhancements

- [ ] **Inbound Callback Recognition:** Add a CallKaro Pre-Call Webhook / Call Memory (`x_call_history`) lookup by incoming caller phone number (`from_number`) so if a candidate calls back on an inbound CallKaro number after a drop, the agent automatically loads their confirmed profile and partial Q&A context.
