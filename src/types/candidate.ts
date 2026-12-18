export type CallOutcome =
  | "completed_screening"
  | "busy_callback_requested"
  | "wrong_number"
  | "not_interested"
  | "dropped_mid_call";

export type ShortlistRecommendation =
  | "Strong Yes"
  | "Yes"
  | "Maybe"
  | "No"
  | "Not Applicable";

export type CallLifecycleStatus =
  | "queued"
  | "in_progress"
  | "completed"
  | "dropped_resumable"
  | "failed";

export interface CandidateProfile {
  id: string;
  phoneNumber: string;
  name?: string;
  college?: string;
  graduationYear?: number;
  city?: string;
  noticePeriod?: string;
  resumeSummary?: string;
  skills?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CallSession {
  id: string;
  candidateId: string;
  callSid?: string;
  agentId: string;
  mode?: "phone" | "web";
  autoResumeOnDrop?: boolean;
  status: CallLifecycleStatus;
  attemptNumber: number;
  parentSessionId?: string;
  language?: "en" | "hi";
  metadataSent: Record<string, string | number | boolean | undefined>;
  createdAt: string;
  updatedAt: string;
}

export interface HrScreeningReport {
  id: string;
  callSid: string;
  candidateId: string;
  sessionId?: string;
  createdAt: string;
  callDurationSec: number;
  hangupReason: string;
  conversionStatus: boolean;
  recordingUrl?: string;
  callLink?: string;
  outcome: CallOutcome;
  preferredLanguage?: string;
  callbackTime?: string;
  verifiedProfile: {
    name?: string;
    college?: string;
    graduationYear?: number;
    city?: string;
    noticePeriod?: string;
  };
  technicalEvaluation: {
    primaryTechStack?: string;
    qaSummary?: string;
    dsaScore: number;
    backendCsScore: number;
    communicationScore: number;
    overallRating: number;
    recommendation: ShortlistRecommendation;
    hrShortlistNotes?: string;
  };
  transcription: string;
  rawPostCallDetail?: Record<string, { value: unknown; comment?: string }>;
}

export interface CallStreamEvent {
  type:
    | "status"
    | "transcript_chunk"
    | "transcript_ready"
    | "report_ready"
    | "resume_scheduled";
  sessionId: string;
  callSid?: string;
  status: CallLifecycleStatus;
  timestamp: string;
  payload?: Record<string, unknown>;
}

export interface ParsedResumeResult {
  name?: string;
  phoneNumber?: string;
  college?: string;
  graduationYear?: number;
  city?: string;
  skills: string[];
  resumeSummary: string;
  extractionSource: "llm" | "heuristic";
}
