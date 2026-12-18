import crypto from "node:crypto";
import { HttpError } from "@/lib/http";
import { jsonStore } from "@/repositories/json-store";
import { callService } from "@/services/call.service";
import { candidateService } from "@/services/candidate.service";
import { callEventBus } from "@/services/event-bus";
import type { CallEndedData } from "@/types/callkaro";
import type {
  CallLifecycleStatus,
  CallOutcome,
  HrScreeningReport,
  ShortlistRecommendation,
} from "@/types/candidate";

export class ReportService {
  async list(): Promise<HrScreeningReport[]> {
    const store = await jsonStore.read();
    return store.reports.sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }

  async getByCallSid(callSid: string): Promise<HrScreeningReport> {
    const store = await jsonStore.read();
    const report = store.reports.find((r) => r.callSid === callSid);
    if (!report) {
      throw new HttpError(404, `Report not found for callSid: ${callSid}`);
    }
    return report;
  }

  /**
   * Processes CallKaro's `call_ended` webhook idempotently by `callSid`,
   * updates session & candidate records, and generates a recruiter-ready HR report.
   */
  async ingestCallEnded(data: CallEndedData): Promise<HrScreeningReport> {
    const storeSnapshot = await jsonStore.read();
    const existing = storeSnapshot.reports.find(
      (r) => r.callSid === data.callSid
    );
    if (existing) {
      return existing;
    }

    const postCall = data.post_call ?? {};
    const outcome = this.parseOutcome(postCall.call_outcome, data);
    const nextStatus = this.deriveLifecycleStatus(outcome, data);

    const matchedSession = storeSnapshot.sessions.find(
      (s) => s.callSid === data.callSid
    );
    const matchedCandidate = matchedSession
      ? await candidateService.getById(matchedSession.candidateId)
      : data.to
        ? await candidateService.findByPhone(data.to)
        : undefined;

    const candidate =
      matchedCandidate ??
      (await candidateService.create({
        phoneNumber: data.to ?? "+910000000000",
        name: this.asString(postCall.candidate_name),
      }));

    // Backfill newly collected candidate basics from the screening call.
    if (outcome !== "wrong_number") {
      await candidateService.update(candidate.id, {
        name: this.asString(postCall.candidate_name) ?? candidate.name,
        college: this.asString(postCall.college) ?? candidate.college,
        graduationYear:
          this.asNumber(postCall.graduation_year) ?? candidate.graduationYear,
        city: this.asString(postCall.city) ?? candidate.city,
        noticePeriod:
          this.asString(postCall.notice_period) ?? candidate.noticePeriod,
      });
    }

    const report: HrScreeningReport = {
      id: crypto.randomUUID(),
      callSid: data.callSid,
      candidateId: candidate.id,
      sessionId: matchedSession?.id,
      createdAt: new Date().toISOString(),
      callDurationSec: data.call_duration ?? 0,
      hangupReason: data.hangup_reason,
      conversionStatus: Boolean(data.conversion_status),
      recordingUrl: data.recordingUrl,
      callLink: data.call_link,
      outcome,
      preferredLanguage: this.asString(postCall.preferred_language),
      callbackTime: this.asString(postCall.callback_time),
      verifiedProfile: {
        name: this.asString(postCall.candidate_name) ?? candidate.name,
        college: this.asString(postCall.college) ?? candidate.college,
        graduationYear:
          this.asNumber(postCall.graduation_year) ?? candidate.graduationYear,
        city: this.asString(postCall.city) ?? candidate.city,
        noticePeriod:
          this.asString(postCall.notice_period) ?? candidate.noticePeriod,
      },
      technicalEvaluation: {
        primaryTechStack: this.asString(postCall.primary_tech_stack),
        qaSummary: this.asString(postCall.technical_qa_summary),
        dsaScore: this.asNumber(postCall.dsa_score) ?? 0,
        backendCsScore: this.asNumber(postCall.backend_cs_score) ?? 0,
        communicationScore: this.asNumber(postCall.communication_score) ?? 0,
        overallRating: this.asNumber(postCall.overall_rating) ?? 0,
        recommendation: this.parseRecommendation(
          postCall.shortlist_recommendation
        ),
        hrShortlistNotes: this.asString(postCall.hr_shortlist_notes),
      },
      transcription: data.transcription ?? "",
      rawPostCallDetail: data.post_call_detail,
    };

    await jsonStore.mutate((store) => {
      if (matchedSession) {
        const idx = store.sessions.findIndex((s) => s.id === matchedSession.id);
        if (idx !== -1) {
          store.sessions[idx] = {
            ...store.sessions[idx],
            status: nextStatus,
            updatedAt: new Date().toISOString(),
          };
        }
      }
      store.reports.push(report);
    });

    if (matchedSession) {
      if (report.transcription) {
        callEventBus.publish({
          type: "transcript_ready",
          sessionId: matchedSession.id,
          callSid: data.callSid,
          status: nextStatus,
          timestamp: new Date().toISOString(),
          payload: { transcription: report.transcription },
        });
      }

      callEventBus.publish({
        type: "report_ready",
        sessionId: matchedSession.id,
        callSid: data.callSid,
        status: nextStatus,
        timestamp: new Date().toISOString(),
        payload: { reportId: report.id, outcome: report.outcome },
      });

      if (
        outcome === "dropped_mid_call" &&
        matchedSession.mode !== "web" &&
        matchedSession.autoResumeOnDrop &&
        matchedSession.attemptNumber < 3
      ) {
        const AUTO_RESUME_DELAY_MS = 20_000;
        const targetSessionId = matchedSession.id;
        setTimeout(() => {
          void callService
            .resumeDroppedCall({ sessionId: targetSessionId })
            .catch(() => {
              // Leave session in dropped_resumable state for manual retry if outbound dispatch fails.
            });
        }, AUTO_RESUME_DELAY_MS);
      }
    }

    return report;
  }

  toCsv(reports: HrScreeningReport[]): string {
    const headers = [
      "callSid",
      "candidateName",
      "college",
      "graduationYear",
      "city",
      "noticePeriod",
      "outcome",
      "preferredLanguage",
      "durationSec",
      "overallRating",
      "dsaScore",
      "backendCsScore",
      "communicationScore",
      "recommendation",
      "primaryTechStack",
      "hrShortlistNotes",
      "recordingUrl",
    ];
    const escape = (v: unknown) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = reports.map((r) => [
      r.callSid,
      r.verifiedProfile.name ?? "",
      r.verifiedProfile.college ?? "",
      r.verifiedProfile.graduationYear ?? "",
      r.verifiedProfile.city ?? "",
      r.verifiedProfile.noticePeriod ?? "",
      r.outcome,
      r.preferredLanguage ?? "",
      r.callDurationSec,
      r.technicalEvaluation.overallRating,
      r.technicalEvaluation.dsaScore,
      r.technicalEvaluation.backendCsScore,
      r.technicalEvaluation.communicationScore,
      r.technicalEvaluation.recommendation,
      r.technicalEvaluation.primaryTechStack ?? "",
      r.technicalEvaluation.hrShortlistNotes ?? "",
      r.recordingUrl ?? "",
    ]);
    return [headers.join(","), ...rows.map((row) => row.map(escape).join(","))].join(
      "\n"
    );
  }

  private parseOutcome(raw: unknown, data: CallEndedData): CallOutcome {
    const value = this.asString(raw);
    const valid: CallOutcome[] = [
      "completed_screening",
      "busy_callback_requested",
      "wrong_number",
      "not_interested",
      "dropped_mid_call",
    ];
    if (value && valid.includes(value as CallOutcome)) {
      return value as CallOutcome;
    }
    if (data.conversion_status) return "completed_screening";
    return "dropped_mid_call";
  }

  private deriveLifecycleStatus(
    outcome: CallOutcome,
    data: CallEndedData
  ): CallLifecycleStatus {
    if (outcome === "dropped_mid_call") {
      return "dropped_resumable";
    }
    if (
      data.hangup_reason === "INVALID_PHONE_NUMBER" ||
      data.hangup_reason === "PRE_CALL_FN_FAILED"
    ) {
      return "failed";
    }
    return "completed";
  }

  private parseRecommendation(raw: unknown): ShortlistRecommendation {
    const value = this.asString(raw);
    const valid: ShortlistRecommendation[] = [
      "Strong Yes",
      "Yes",
      "Maybe",
      "No",
      "Not Applicable",
    ];
    if (value && valid.includes(value as ShortlistRecommendation)) {
      return value as ShortlistRecommendation;
    }
    return "Not Applicable";
  }

  private asString(value: unknown): string | undefined {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  private asNumber(value: unknown): number | undefined {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() !== "") {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : undefined;
    }
    return undefined;
  }
}

export const reportService = new ReportService();
