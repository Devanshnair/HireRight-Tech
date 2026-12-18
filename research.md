# CallKaro AI — Platform & Technical Research

Factual reference gathered from [docs.callkaro.ai](https://docs.callkaro.ai) and the OpenAPI specification (`docs.callkaro.ai/api-reference/openapi.json`).

---

## 1. Agent Types & Prompt Modes

CallKaro AI provides **Voice Agents** (inbound/outbound phone calls and web voice widgets) and **Chat Agents** (WhatsApp, Instagram, and web chat widgets).

Voice Agents support four prompt architectures:

| Mode | Structure | Strengths | Constraints |
| :--- | :--- | :--- | :--- |
| **Mode 1: Basic** | Single text box with all instructions. | Fast to set up and edit. | Harder to manage as rules grow; single long prompt sent every turn. |
| **Mode 2: Advanced** | Six structured boxes: Role, Goal, Instructions, Call Flow, Guardrails, Rebuttals. | Clean rule separation; zero transition latency; preserves full call context. | Entire prompt runs on every turn; requires explicit `end_call` triggering. |
| **Mode 3: Multi-Prompt** | Base Prompt + Start Capability + modular Capabilities (`Default` LLM or `Jev`/`Luna` router). | Lower token load per turn; focused context per stage. | Requires tuning capability descriptions to avoid early/late switches. |
| **Mode 4: Pathway** | Visual node graph (`LLM`, `IVR`, `Wait`, `End Call`) + Agent Persona + Conditions + Global Nodes. | Clear branching; Global Nodes handle universal exits from anywhere; live node highlight in `Test UI Call`. | Setting `Required` on Extract Variables can trap the agent if a caller refuses; switching messages need care to avoid robotic seams. |

**Prompt Formatting Note:** CallKaro docs explicitly warn against emojis, special characters, and arrow symbols (`->`) in system prompts, as they can disrupt live voice synthesis and LLM parsing.

---

## 2. Pricing, Credits & Model Stack

### 2.1 Pricing Tiers & Credits
- **Usage-Based Pricing:** Pay-as-you-go from your CallKaro credit balance. Unlocks custom selection of LLMs, Voices, and Transcribers.
- **Per-Minute Pricing (Pulse):** Fixed ₹/min rate (rounded up to the next full minute). Locks LLM, Voice, and Transcriber to preset defaults.
- **Unified Credit Pool:** LLM, TTS, STT, telephony, and post-call analysis are all billed together from your single CallKaro credit balance — you do not purchase ElevenLabs, Soniox, Sarvam, or OpenAI separately inside Voice Agents.
- **Where to Check on the Dashboard:**
  - `callkaro.ai/dashboard/billing` — View credit balance (including signup credits), plan mode, and usage reports.
  - `callkaro.ai/dashboard/call-history` — Hover over **Cost** on any call (or export to Excel) to inspect `Call Credits`, `STT Credits`, `TTS Credits`, `LLM Credits`, `Analysis Credits`, and `Total Credits`.
  - **Agent Builder → Models** — Unlocked provider dropdowns confirm Usage-Based access.
- *(Standalone LLM API calls to `llm.callkaro.ai` use separate `ck_live_` API keys and token-based billing.)*

### 2.2 Supported Providers

| Layer | Options Documented | Notes |
| :--- | :--- | :--- |
| **Real-Time LLM** | `callkaro/arjuna-2.5`, GPT-4.1 / 4.1-mini / 5.1 / 5.2, Llama | `callkaro/arjuna-2.5` is recommended for low-latency voice; supports Secondary LLM automatic failover. |
| **Post-Call LLM** | `callkaro/krishna-2.5` | Dedicated to transcript parsing and structured variable extraction (`Text`, `Selector`, `Boolean`, `Number`). |
| **Voice (TTS)** | ElevenLabs, Sarvam, Cartesia, Azure | **ElevenLabs** is recommended for Hindi and English and supports **Breaktime** (natural pauses). **Sarvam** (`bulbul`) covers Indian languages well; **Cartesia** suits other languages; **Azure** is budget. |
| **Transcriber (STT)** | Soniox, Sarvam, ElevenLabs, Deepgram, Groq, Azure | **Soniox** is the only UI option supporting multiple simultaneous languages, General Context, Translation Terms, and custom **Keywords** (useful for tech terms). **Sarvam** is documented as best for Hindi and natural Hinglish. |

---

## 3. Language Handling & Metadata

### 3.1 Metadata Variables
- Pre-call metadata (from Outbound API, Batch CSV, or Test Call input) is read in prompts via `{{metadata.<key>}}` and in Pathway/A-B rules via `metadata.<key>`.
- Missing or empty keys must be handled in prompt guardrails so the agent never reads placeholders or blank values aloud.

### 3.2 Language Switching Controls
Under **8. Agent Configurations**:
- **Language Switching (ON/OFF):** Automatically switches the agent's language mid-call based on caller speech, tuned by `Allowed Languages`, `Language Switch Min Words`, `Language Lock-in Time`, and `Language Switching Instructions`.
- **Language Switching V1 (ON/OFF):** Switches only after asking for and receiving the user's explicit consent.
- **13. Switch Agent Language & Prompt Snippets:** Adds explicit target languages, switch triggers, and high-priority `Language Switching`, `Model Response`, `Security Guardrails`, `Hold Call`, and `Function Calling` snippets.

*For an agent that naturally follows Hindi, English, or Hinglish without interrupting the flow, keep `Language Switching` **ON** and `Language Switching V1` **OFF**.*

---

## 4. Testing, Telephony & API Capabilities

### 4.1 Pre-Verification Testing Rules
- Full outbound calling, Batch CSVs, and calling arbitrary numbers require **Business Verification** (GST + CIN PDFs, 24–48h approval).
- Before verification, you can build full agents, run browser **Test UI Calls**, and place real **Test Calls** to **OTP-verified personal numbers** (`Dashboard → Settings → Verified Phone Numbers`, verified via 6-digit WhatsApp OTP).

### 4.2 API & Webhook Surface (`openapi.json` & `webhook/`)
- **Documented Endpoints:** `/call/outbound`, `/call/campaign`, `/whatsapp/send-template`, `/whatsapp/messages`, `/workflow/assign`, `/contact/create`, `/contact/update`, `/contact/get`.
- **Webhook (`call_ended`):** Delivers `callSid`, `call_duration`, `hangup_reason`, `recordingUrl`, `transcription`, `call_metadata`, `post_call`, `post_call_detail` (values + AI reasoning), `conversion_status`, `disposition_reason`, and `call_link`. Retries up to 3 times on `5xx`/timeouts; deduplicate on `callSid`.

### 4.3 Stretch Feature Feasibility
- **Dropped-Call Resume:** Supported natively via **Call Memory** (`x_call_history` with transcripts inside a Pre-Call Function) or externally via our backend ingesting `call_ended` and triggering `/call/outbound` with `metadata.is_resume` and `metadata.resume_context`.
- **Live Streaming Transcription:** CallKaro's public REST API and Voice Widget JS API (`window.CallKaro`) do **not** stream mid-call phone transcripts (`call_ended` delivers the full transcript after hangup, and Widget JS docs note no host-page transcript access). Real-time UI updates work via SSE call-lifecycle events for phone calls, or via true word-by-word streaming using `llm.callkaro.ai/llm/v1/chat/completions` (`stream: true`) in a browser interview mode.
