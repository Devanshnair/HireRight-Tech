# HireRight Tech — AI SDE Screening Platform

Automated first-round Software Development Engineer (SDE) screening built on **CallKaro AI** and **Next.js 15**. Conducts natural English, Hindi, and Hinglish screening calls anchored on candidate CVs, handles edge cases, recovers dropped calls with context, and produces structured HR shortlist reports.

![HireRight Tech Landing Page](docs/landing-preview.jpg)

---

## Core Capabilities

| Feature | How It Works |
| :--- | :--- |
| **Voice Screening Agent** | CallKaro Pathways flow (`intro_confirm_and_basics` → `technical_screening` → `close_and_notify`) with global handlers for busy/callback, wrong number, and not interested. |
| **Dynamic Metadata & CV Parsing** | Reads pre-call metadata (`name`, `college`, `graduation_year`, `city`, `skills`, `resume_summary`), confirms non-empty fields without exposing placeholders, and asks only what is missing. Upload `.pdf`, `.txt`, or `.md` CVs via `/api/candidates/parse-resume`. |
| **Dropped-Call Context Recovery** | Detects `dropped_mid_call` in `call_ended` webhooks, saves verified basics + partial Q&A summary, and redials (auto 20s callback or manual trigger) with `is_resume` and `resume_context`. |
| **Live Call Monitor & Web Interview** | Streams call lifecycle and transcript chunks over SSE (`/api/calls/[id]/stream`), plus a browser Web-Interview mode (`arjuna-2.5` streaming + Web Speech API dictation). |
| **HR Shortlist Reports & CSV** | Extracts 16 post-call variables (`krishna-2.5`) into scored candidate cards (`DSA`, `Backend/CS`, `Communication`, `Overall`), audio playback, transcripts, and 1-click CSV export (`/api/reports/export`). |

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS v4 |
| **Validation & Parsing** | Zod, `unpdf` (PDF text extraction) |
| **Voice & LLM** | CallKaro Outbound & Webhook APIs, `arjuna-2.5` (streaming), `krishna-2.5` (extraction) |
| **Persistence** | Local JSON store (`./data/store.json`) |

---

## Quick Start

### 1. Install & Configure

```bash
git clone git@github.com-personal:Devanshnair/HireRight-Tech.git
cd HireRight-Tech
npm install
cp .env.example .env.local
```

### 2. Environment Variables

| Variable | Required | Description |
| :--- | :--- | :--- |
| `CALLKARO_API_KEY` | For live phone calls | CallKaro API key from Dashboard → API Key |
| `CALLKARO_AGENT_ID` | For live phone calls | Voice agent ID from CallKaro dashboard URL |
| `CALLKARO_API_BASE_URL` | Optional | Defaults to `https://api.callkaro.ai` |
| `CALLKARO_LLM_API_KEY` | For Web Interview / LLM CV parse | Starts with `ck_live_...` from CallKaro LLM API Platform |
| `CALLKARO_LLM_BASE_URL` | Optional | Defaults to `https://llm.callkaro.ai/llm/v1` |
| `CALLKARO_WEBHOOK_SECRET` | Optional | Leave blank for open local testing, or match `x-webhook-secret` header |
| `DATA_STORE_PATH` | Optional | Defaults to `./data/store.json` |

### 3. Run Locally

```bash
npm run dev        # Start dev server at http://localhost:3000
npm run typecheck  # TypeScript check (tsc --noEmit)
npm run build      # Production build
npm run start      # Run production server
```

### 4. Local Webhook Tunnel (Optional for Live Drop Recovery)

```bash
ngrok http 3000 --url https://your-domain.ngrok-free.app
```

Bind `https://your-domain.ngrok-free.app/api/webhooks/callkaro` under **CallKaro Dashboard → Webhook** (`call_ended` enabled).

---

## Routes & API Endpoints

| Route | Method | Purpose |
| :--- | :--- | :--- |
| `/` | UI | Landing page and workflow overview |
| `/candidates` | UI | Applicant intake (PDF/TXT/MD resume upload + presets) |
| `/candidates/[id]` | UI | Trigger outbound calls, monitor SSE stream, run Web Interview, simulate webhooks |
| `/reports` | UI | Filterable HR shortlist table + CSV download |
| `/reports/[callSid]` | UI | Full candidate report, scores, audio recording, transcript |
| `/api/health` | `GET` | Service health and `.env` integration readiness flags |
| `/api/candidates` | `GET`, `POST` | List or create candidate profiles |
| `/api/candidates/parse-resume` | `POST` | Extract profile & skills from `.pdf` / `.txt` / `.md` |
| `/api/calls/trigger` | `POST` | Dispatch CallKaro outbound screening call |
| `/api/calls/[id]/resume` | `POST` | Re-dial dropped call with `resume_context` |
| `/api/calls/[id]/stream` | `GET` | SSE stream (`status`, `transcript_chunk`, `report_ready`, `resume_scheduled`) |
| `/api/webhooks/callkaro` | `POST` | Ingest CallKaro `call_ended` events & trigger auto-resume |
| `/api/interview/start` \| `turn` \| `complete` | `POST` | Streaming browser Web-Interview endpoints |
| `/api/reports` \| `/api/reports/export` | `GET` | Fetch HR reports JSON or download `.csv` |

---

## Project Structure

```text
src/
├── app/            # Next.js App Router pages & REST/SSE API handlers
├── components/     # Modular landing, candidate, call monitor & report UI
├── controllers/    # Zod request validation & HTTP error mapping
├── services/       # CallKaro dispatch, resume parsing, streaming & reporting
├── repositories/   # JSON persistence store (./data/store.json)
├── lib/            # Env loader, HTTP helpers, CallKaro REST/LLM client
└── types/          # Shared CallKaro & domain TypeScript interfaces
```

---

## Project Docs

| Document | Contents |
| :--- | :--- |
| [phase1-agent-spec.md](phase1-agent-spec.md) | Copy-paste CallKaro Pathway prompts, snippets, settings & 16 post-call variables |
| [research.md](research.md) | CallKaro platform architecture, STT/TTS/LLM benchmarks & API notes |
| [roadmap.md](roadmap.md) | Phase 1–3 implementation milestones |
