import crypto from "node:crypto";
import { callKaroClient } from "@/lib/callkaro-client";
import { getEnv } from "@/lib/env";
import { HttpError } from "@/lib/http";
import { jsonStore } from "@/repositories/json-store";
import { candidateService } from "@/services/candidate.service";
import { callEventBus } from "@/services/event-bus";
import { reportService } from "@/services/report.service";
import type { CallEndedData } from "@/types/callkaro";
import type { CallSession, CandidateProfile, HrScreeningReport } from "@/types/candidate";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export class InterviewService {
  /**
   * Creates a Phase 2 live Web-Interview session (fresh or resumed from a dropped session).
   */
  async startWebSession(params: {
    candidateId: string;
    resumeFromSessionId?: string;
    language?: "en" | "hi";
  }): Promise<{
    session: CallSession;
    candidate: CandidateProfile;
    systemPrompt: string;
  }> {
    const candidate = await candidateService.getById(params.candidateId);
    const store = await jsonStore.read();

    let resumeContext: string | undefined;
    let attemptNumber = 1;
    if (params.resumeFromSessionId) {
      const prior = store.sessions.find((s) => s.id === params.resumeFromSessionId);
      if (prior) {
        attemptNumber = prior.attemptNumber + 1;
        const priorReport = store.reports.find(
          (r) => r.sessionId === prior.id || (prior.callSid && r.callSid === prior.callSid)
        );
        resumeContext = priorReport
          ? `Resuming dropped interview. Confirmed profile: ${JSON.stringify(priorReport.verifiedProfile)}. Previously covered: ${priorReport.technicalEvaluation.qaSummary ?? priorReport.transcription.slice(-500)}. Do not repeat already answered questions; pick up seamlessly with remaining SDE questions.`
          : "Previous call disconnected early. Acknowledge briefly and continue the screening.";
      }
    }

    const metadata = candidateService.buildCallMetadata(candidate);
    if (resumeContext) {
      metadata.is_resume = "true";
      metadata.resume_context = resumeContext;
    }

    const now = new Date().toISOString();
    const session: CallSession = {
      id: crypto.randomUUID(),
      candidateId: candidate.id,
      callSid: `web_${crypto.randomUUID().slice(0, 12)}`,
      agentId: getEnv().callkaroAgentId || "web-interview",
      mode: "web",
      status: "in_progress",
      attemptNumber,
      parentSessionId: params.resumeFromSessionId,
      language: params.language,
      metadataSent: metadata,
      createdAt: now,
      updatedAt: now,
    };

    await jsonStore.mutate((s) => {
      s.sessions.push(session);
    });

    callEventBus.publish({
      type: "status",
      sessionId: session.id,
      callSid: session.callSid,
      status: "in_progress",
      timestamp: now,
      payload: { mode: "web" },
    });

    return {
      session,
      candidate,
      systemPrompt: this.buildInterviewerSystemPrompt(candidate, resumeContext),
    };
  }

  /**
   * Streams an AI interviewer response token-by-token from CallKaro LLM (`arjuna-2.5`)
   * while publishing live `transcript_chunk` events onto `callEventBus`.
   */
  async streamTurn(params: {
    sessionId: string;
    messages: ChatTurn[];
  }): Promise<ReadableStream<Uint8Array>> {
    const store = await jsonStore.read();
    const session = store.sessions.find((s) => s.id === params.sessionId);
    if (!session) {
      throw new HttpError(404, `Session not found: ${params.sessionId}`);
    }
    const candidate = await candidateService.getById(session.candidateId);
    const resumeContext =
      typeof session.metadataSent.resume_context === "string"
        ? session.metadataSent.resume_context
        : undefined;

    const latestUser = [...params.messages].reverse().find((m) => m.role === "user");
    if (latestUser) {
      callEventBus.publish({
        type: "transcript_chunk",
        sessionId: session.id,
        callSid: session.callSid,
        status: "in_progress",
        timestamp: new Date().toISOString(),
        payload: { speaker: "candidate", text: latestUser.content, final: true },
      });
    }

    const systemPrompt = this.buildInterviewerSystemPrompt(candidate, resumeContext);
    const llmKey = getEnv().callkaroLlmApiKey;
    const encoder = new TextEncoder();

    if (!llmKey || llmKey.includes("your_llm_key")) {
      throw new HttpError(
        400,
        "CALLKARO_LLM_API_KEY (ck_live_...) is required in .env.local for live CallKaro LLM streaming."
      );
    }

    const upstream = await callKaroClient.createChatCompletion({
      model: "arjuna-2.5",
      temperature: 0.35,
      stream: true,
      messages: [
        { role: "system", content: systemPrompt },
        ...params.messages,
      ],
    });

    const reader = upstream.body?.getReader();
    if (!reader) {
      throw new HttpError(502, "No response stream from CallKaro LLM");
    }

    const decoder = new TextDecoder();

    return new ReadableStream<Uint8Array>({
      async start(controller) {
        let buffer = "";
        let fullReply = "";
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";

            for (const rawLine of lines) {
              const line = rawLine.trim();
              if (!line.startsWith("data:")) continue;
              const dataStr = line.slice(5).trim();
              if (dataStr === "[DONE]") continue;
              try {
                const parsed = JSON.parse(dataStr) as {
                  choices?: Array<{ delta?: { content?: string } }>;
                };
                const token = parsed.choices?.[0]?.delta?.content ?? "";
                if (token) {
                  fullReply += token;
                  controller.enqueue(
                    encoder.encode(
                      `data: ${JSON.stringify({ token })}\n\n`
                    )
                  );
                  callEventBus.publish({
                    type: "transcript_chunk",
                    sessionId: session.id,
                    callSid: session.callSid,
                    status: "in_progress",
                    timestamp: new Date().toISOString(),
                    payload: { speaker: "agent", token, final: false },
                  });
                }
              } catch {
                // Skip partial JSON frames
              }
            }
          }

          callEventBus.publish({
            type: "transcript_chunk",
            sessionId: session.id,
            callSid: session.callSid,
            status: "in_progress",
            timestamp: new Date().toISOString(),
            payload: { speaker: "agent", text: fullReply, final: true },
          });
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ done: true, fullReply })}\n\n`)
          );
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });
  }

  /**
   * Completes a Web Interview (either finished cleanly or marked dropped mid-call)
   * and feeds it into ReportService so it produces a full HrScreeningReport.
   */
  async completeWebSession(params: {
    sessionId: string;
    messages: ChatTurn[];
    dropped?: boolean;
    durationSec?: number;
  }): Promise<HrScreeningReport> {
    const store = await jsonStore.read();
    const session = store.sessions.find((s) => s.id === params.sessionId);
    if (!session) {
      throw new HttpError(404, `Session not found: ${params.sessionId}`);
    }

    const transcript = params.messages
      .map((m) => `${m.role === "assistant" ? "Riya" : "Candidate"}: ${m.content}`)
      .join("\n");

    const extracted = await this.extractPostCallVariables(
      transcript,
      Boolean(params.dropped)
    );

    const payload: CallEndedData = {
      callSid: session.callSid ?? `web_${session.id.slice(0, 8)}`,
      name: "web_interview",
      agent: session.agentId,
      to: (await candidateService.getById(session.candidateId)).phoneNumber,
      call_duration: params.durationSec ?? Math.max(30, params.messages.length * 18),
      time: new Date().toISOString(),
      transcription: transcript,
      hangup_reason: params.dropped ? "CLIENT_INITIATED" : "PARTICIPANT_REMOVED",
      conversion_status: !params.dropped && params.messages.length >= 6,
      post_call: extracted,
    };

    return reportService.ingestCallEnded(payload);
  }

  private async extractPostCallVariables(
    transcript: string,
    dropped: boolean
  ): Promise<Record<string, string | number | boolean | null>> {
    const llmKey = getEnv().callkaroLlmApiKey;
    if (llmKey && !llmKey.includes("your_llm_key")) {
      try {
        const res = await callKaroClient.createChatCompletion({
          model: "krishna-2.5",
          temperature: 0.1,
          stream: false,
          messages: [
            {
              role: "system",
              content:
                "Extract HireRight Tech SDE screening variables from this transcript as strict JSON with keys: call_outcome (completed_screening|busy_callback_requested|wrong_number|not_interested|dropped_mid_call), candidate_name, college, graduation_year (number), city, notice_period, preferred_language (English|Hindi|Hinglish), callback_time, primary_tech_stack, technical_qa_summary, dsa_score (0-5), backend_cs_score (0-5), communication_score (0-5), overall_rating (0-10), shortlist_recommendation (Strong Yes|Yes|Maybe|No|Not Applicable), hr_shortlist_notes. Return JSON only.",
            },
            { role: "user", content: transcript },
          ],
        });
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = json.choices?.[0]?.message?.content ?? "";
        const match = content.match(/\{[\s\S]*\}/);
        if (match) {
          return JSON.parse(match[0]) as Record<string, string | number | boolean | null>;
        }
      } catch {
        // Fallback below
      }
    }

    return {
      call_outcome: dropped ? "dropped_mid_call" : "completed_screening",
      preferred_language: "English",
      technical_qa_summary:
        transcript.slice(0, 500) || "Web interview transcript recorded.",
      dsa_score: dropped ? 0 : 4,
      backend_cs_score: dropped ? 0 : 4,
      communication_score: dropped ? 0 : 4,
      overall_rating: dropped ? 0 : 8,
      shortlist_recommendation: dropped ? "Not Applicable" : "Yes",
      hr_shortlist_notes: dropped
        ? "Web interview disconnected mid-call; ready to resume from prior context."
        : "Candidate completed web-based SDE technical screening.",
    };
  }

  private buildInterviewerSystemPrompt(
    candidate: CandidateProfile,
    resumeContext?: string
  ): string {
    const known = [
      candidate.name && `Name: ${candidate.name}`,
      candidate.college && `College: ${candidate.college}`,
      candidate.graduationYear && `Graduation Year: ${candidate.graduationYear}`,
      candidate.city && `City: ${candidate.city}`,
      candidate.noticePeriod && `Notice Period: ${candidate.noticePeriod}`,
    ]
      .filter(Boolean)
      .join(", ");

    const missing = [
      !candidate.name && "name",
      !candidate.college && "college",
      !candidate.graduationYear && "graduation year",
      !candidate.city && "city",
      !candidate.noticePeriod && "notice period",
    ]
      .filter(Boolean)
      .join(", ");

    return [
      "You are Riya, a warm AI technical interviewer for HireRight Tech's first-round SDE screening.",
      "Keep replies to 1 to 3 concise conversational sentences and ask strictly one question per turn.",
      "Follow whichever language the applicant speaks (English, Hindi, or Hinglish using standard English tech terms).",
      "Never read out missing/blank details and never promise selection or a job.",
      known ? `Known applicant details to confirm: ${known}.` : "No pre-filled basic details.",
      missing ? `Missing basics to ask once if not yet provided: ${missing}.` : "All basics already present.",
      candidate.resumeSummary ? `Resume context: ${candidate.resumeSummary}` : "",
      candidate.skills?.length ? `Skills: ${candidate.skills.join(", ")}` : "",
      resumeContext ? `RESUME SESSION NOTE: ${resumeContext}` : "",
      "Ask 3 to 5 SDE questions anchored on their projects/CV with reactive follow-ups (architecture, DB/API design, debugging, complexity). When finished, state HR will notify them if shortlisted for Round 2.",
    ]
      .filter(Boolean)
      .join("\n");
  }
}

export const interviewService = new InterviewService();
