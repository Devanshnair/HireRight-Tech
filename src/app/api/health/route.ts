import { getEnv } from "@/lib/env";
import { ok } from "@/lib/http";

export async function GET() {
  const env = getEnv();
  return ok({
    service: "hireright-callkaro-backend",
    timestamp: new Date().toISOString(),
    integrations: {
      callkaroOutboundConfigured: Boolean(
        env.callkaroApiKey &&
          !env.callkaroApiKey.includes("your_key") &&
          env.callkaroAgentId &&
          !env.callkaroAgentId.includes("your_agent_id")
      ),
      callkaroLlmConfigured: Boolean(
        env.callkaroLlmApiKey && !env.callkaroLlmApiKey.includes("your_llm_key")
      ),
      webhookSecretConfigured: Boolean(
        env.webhookSecret && !env.webhookSecret.includes("replace_with")
      ),
    },
  });
}
