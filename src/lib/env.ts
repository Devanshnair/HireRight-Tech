import path from "node:path";

export interface AppEnv {
  callkaroApiKey: string;
  callkaroAgentId: string;
  callkaroApiBaseUrl: string;
  callkaroLlmApiKey: string;
  callkaroLlmBaseUrl: string;
  webhookSecret: string;
  dataStorePath: string;
}

export function getEnv(): AppEnv {
  return {
    callkaroApiKey: process.env.CALLKARO_API_KEY ?? "",
    callkaroAgentId: process.env.CALLKARO_AGENT_ID ?? "",
    callkaroApiBaseUrl:
      process.env.CALLKARO_API_BASE_URL ?? "https://api.callkaro.ai",
    callkaroLlmApiKey: process.env.CALLKARO_LLM_API_KEY ?? "",
    callkaroLlmBaseUrl:
      process.env.CALLKARO_LLM_BASE_URL ?? "https://llm.callkaro.ai/llm/v1",
    webhookSecret: process.env.CALLKARO_WEBHOOK_SECRET ?? "",
    dataStorePath: path.resolve(
      process.cwd(),
      process.env.DATA_STORE_PATH ?? "./data/store.json"
    ),
  };
}
