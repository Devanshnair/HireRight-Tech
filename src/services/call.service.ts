import crypto from "node:crypto";
import { callKaroClient } from "@/lib/callkaro-client";
import { getEnv } from "@/lib/env";
import { HttpError } from "@/lib/http";
import { jsonStore } from "@/repositories/json-store";
import { candidateService } from "@/services/candidate.service";
import { callEventBus } from "@/services/event-bus";
import type { CallKaroLanguage, OutboundCallMetadata } from "@/types/callkaro";
import type { CallSession, HrScreeningReport } from "@/types/candidate";

export interface TriggerCallInput {
  candidateId: string;
  agentId?: string;
  language?: CallKaroLanguage;
  scheduleAt?: string;
  autoResumeOnDrop?: boolean;
}

export class CallService {
  async getSession(sessionId: string): Promise<CallSession> {
    const store = await jsonStore.read();
    const session = store.sessions.find((s) => s.id === sessionId);
    if (!session) {
      throw new HttpError(404, `Call session not found: ${sessionId}`);
    }
    return session;
  }

  async listSessions(candidateId?: string): Promise<CallSession[]> {
    const store = await jsonStore.read();
    const list = candidateId
      ? store.sessions.filter((s) => s.candidateId === candidateId)
      : store.sessions;
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async findSessionByCallSid(callSid: string): Promise<CallSession | undefined> {
    const store = await jsonStore.read();
    return store.sessions.find((s) => s.callSid === callSid);
  }

  async triggerScreeningCall(input: TriggerCallInput): Promise<CallSession> {
    const candidate = await candidateService.getById(input.candidateId);
    const agentId = input.agentId ?? getEnv().callkaroAgentId;
    if (!agentId) {
      throw new HttpError(400, "agentId is required (or set CALLKARO_AGENT_ID)");
    }

    const metadata = candidateService.buildCallMetadata(candidate);
    return this.dispatchOutboundCall({
      candidateId: candidate.id,
      toNumber: candidate.phoneNumber,
      agentId,
      language: input.language,
      scheduleAt: input.scheduleAt,
      autoResumeOnDrop: input.autoResumeOnDrop,
      metadata,
      attemptNumber: 1,
    });
  }

  /**
   * Phase 2 Stretch Feature:
   * Recovers prior confirmed basics and partial Q&A from a dropped session
   * so the agent resumes from where the call disconnected instead of restarting.
   */
  async resumeDroppedCall(params: {
    sessionId: string;
    scheduleAt?: string;
  }): Promise<CallSession> {
    const store = await jsonStore.read();
    const priorSession = store.sessions.find((s) => s.id === params.sessionId);
    if (!priorSession) {
      throw new HttpError(404, `Call session not found: ${params.sessionId}`);
    }

    const candidate = await candidateService.getById(priorSession.candidateId);
    const priorReport = store.reports.find(
      (r) =>
        r.sessionId === priorSession.id ||
        (priorSession.callSid && r.callSid === priorSession.callSid)
    );

    const metadata = candidateService.buildCallMetadata(candidate);
    metadata.is_resume = "true";
    metadata.resume_context = this.buildResumeContext(priorReport);

    const newSession = await this.dispatchOutboundCall({
      candidateId: candidate.id,
      toNumber: candidate.phoneNumber,
      agentId: priorSession.agentId,
      language: priorSession.language,
      scheduleAt: params.scheduleAt,
      autoResumeOnDrop: priorSession.autoResumeOnDrop,
      metadata,
      attemptNumber: priorSession.attemptNumber + 1,
      parentSessionId: priorSession.id,
    });

    callEventBus.publish({
      type: "resume_scheduled",
      sessionId: priorSession.id,
      callSid: newSession.callSid,
      status: newSession.status,
      timestamp: new Date().toISOString(),
      payload: { resumedSessionId: newSession.id },
    });

    return newSession;
  }

  private async dispatchOutboundCall(params: {
    candidateId: string;
    toNumber: string;
    agentId: string;
    language?: CallKaroLanguage;
    scheduleAt?: string;
    autoResumeOnDrop?: boolean;
    metadata: OutboundCallMetadata;
    attemptNumber: number;
    parentSessionId?: string;
  }): Promise<CallSession> {
    const response = await callKaroClient.createOutboundCall({
      to_number: params.toNumber,
      agent_id: params.agentId,
      language: params.language,
      schedule_at: params.scheduleAt,
      metadata: params.metadata,
    });

    const now = new Date().toISOString();
    const session: CallSession = {
      id: crypto.randomUUID(),
      candidateId: params.candidateId,
      callSid: response.call_sid ?? response.call_id,
      agentId: params.agentId,
      mode: "phone",
      autoResumeOnDrop: params.autoResumeOnDrop,
      status: "queued",
      attemptNumber: params.attemptNumber,
      parentSessionId: params.parentSessionId,
      language:
        params.language === "en" || params.language === "hi"
          ? params.language
          : undefined,
      metadataSent: params.metadata,
      createdAt: now,
      updatedAt: now,
    };

    await jsonStore.mutate((store) => {
      store.sessions.push(session);
    });

    callEventBus.publish({
      type: "status",
      sessionId: session.id,
      callSid: session.callSid,
      status: session.status,
      timestamp: now,
    });

    return session;
  }

  private buildResumeContext(report?: HrScreeningReport): string {
    if (!report) {
      return "Previous call disconnected early. Re-confirm any missing basics briefly and proceed with the remaining SDE questions.";
    }

    const parts: string[] = [];
    const vp = report.verifiedProfile;
    const confirmed = [
      vp.name && `Name: ${vp.name}`,
      vp.college && `College: ${vp.college}`,
      vp.graduationYear && `Graduation Year: ${vp.graduationYear}`,
      vp.city && `City: ${vp.city}`,
      vp.noticePeriod && `Notice Period: ${vp.noticePeriod}`,
    ].filter(Boolean);

    if (confirmed.length > 0) {
      parts.push(`Already confirmed details (do not re-ask): ${confirmed.join(", ")}.`);
    }
    if (report.technicalEvaluation.primaryTechStack) {
      parts.push(`Tech stack covered: ${report.technicalEvaluation.primaryTechStack}.`);
    }
    if (report.technicalEvaluation.qaSummary) {
      parts.push(`Questions already asked: ${report.technicalEvaluation.qaSummary}`);
    } else if (report.transcription) {
      parts.push(
        `Earlier partial transcript snippet: ${report.transcription.slice(-600)}`
      );
    }

    return (
      parts.join(" ") ||
      "Resume politely from where the previous screening call dropped."
    );
  }
}

export const callService = new CallService();
