import { getEnv } from "@/lib/env";
import { HttpError } from "@/lib/http";
import type {
  OutboundCallRequest,
  OutboundCallResponse,
} from "@/types/callkaro";

export class CallKaroClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly llmBaseUrl: string;
  private readonly llmApiKey: string;

  constructor() {
    const env = getEnv();
    this.baseUrl = env.callkaroApiBaseUrl.replace(/\/$/, "");
    this.apiKey = env.callkaroApiKey;
    this.llmBaseUrl = env.callkaroLlmBaseUrl.replace(/\/$/, "");
    this.llmApiKey = env.callkaroLlmApiKey;
  }

  /**
   * Places an outbound call through CallKaro's POST /call/outbound endpoint.
   */
  async createOutboundCall(
    payload: OutboundCallRequest
  ): Promise<OutboundCallResponse> {
    if (!this.apiKey) {
      throw new HttpError(500, "CALLKARO_API_KEY is not configured");
    }

    const res = await fetch(`${this.baseUrl}/call/outbound`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": this.apiKey,
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    if (!res.ok) {
      throw new HttpError(
        res.status,
        typeof data.message === "string"
          ? data.message
          : "CallKaro outbound call failed",
        data
      );
    }

    return data as unknown as OutboundCallResponse;
  }

  /**
   * Calls CallKaro's OpenAI-compatible LLM endpoint (Phase 2 streaming / report enrichment).
   */
  async createChatCompletion(params: {
    model: string;
    messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
    temperature?: number;
    stream?: boolean;
  }): Promise<Response> {
    if (!this.llmApiKey) {
      throw new HttpError(500, "CALLKARO_LLM_API_KEY is not configured");
    }

    const res = await fetch(`${this.llmBaseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.llmApiKey}`,
      },
      body: JSON.stringify({
        model: params.model,
        messages: params.messages,
        temperature: params.temperature ?? 0.3,
        stream: params.stream ?? false,
      }),
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      throw new HttpError(
        res.status,
        `CallKaro LLM request failed: ${errorText || res.statusText}`
      );
    }

    return res;
  }
}

export const callKaroClient = new CallKaroClient();
