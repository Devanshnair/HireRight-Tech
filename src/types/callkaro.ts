export type CallKaroLanguage =
  | "hi"
  | "en"
  | "kn"
  | "mr"
  | "ta"
  | "te"
  | "bn"
  | "gu"
  | "ml";

export interface OutboundCallMetadata {
  name?: string;
  college?: string;
  graduation_year?: string | number;
  city?: string;
  resume_summary?: string;
  skills?: string;
  is_resume?: string;
  resume_context?: string;
  remaining_questions?: number;
  [key: string]: string | number | boolean | undefined;
}

export interface OutboundCallRequest {
  to_number: string;
  agent_id: string;
  batch_id?: string;
  metadata?: OutboundCallMetadata;
  schedule_at?: string;
  min_trigger_time?: string;
  max_trigger_time?: string;
  carry_over?: boolean;
  number_of_retries?: number;
  gap_between_retries?: number | number[];
  priority?: number;
  language?: CallKaroLanguage;
}

export interface OutboundCallResponse {
  status: string;
  message: string;
  call_sid?: string;
  call_id?: string;
}

export interface PostCallDetailEntry {
  value: string | number | boolean | null;
  comment?: string;
}

export interface CallFunctionInvocation {
  name: string;
  success: boolean;
  timestamp: string;
}

export interface CallEndedData {
  callSid: string;
  name?: string;
  agent: string;
  versionId?: string;
  from?: string;
  to?: string;
  recordingUrl?: string;
  call_duration: number;
  time: string;
  transcription: string;
  batchId?: string;
  hangup_reason: string;
  call_metadata?: Record<string, unknown>;
  try_count?: number;
  post_call?: Record<string, string | number | boolean | null>;
  post_call_detail?: Record<string, PostCallDetailEntry>;
  functions_called?: CallFunctionInvocation[];
  disposition_reason?: string;
  conversion_status?: boolean;
  next_call_scheduled?: boolean;
  call_link?: string;
}

export interface CallEndedWebhookPayload {
  event: "call_ended" | string;
  data: CallEndedData;
}
