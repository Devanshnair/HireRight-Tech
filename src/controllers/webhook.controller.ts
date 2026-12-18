import { NextRequest } from "next/server";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { HttpError, handleControllerError, ok } from "@/lib/http";
import { reportService } from "@/services/report.service";
import type { CallEndedData } from "@/types/callkaro";

const webhookEnvelopeSchema = z.object({
  event: z.string(),
  data: z.record(z.unknown()),
});

export class WebhookController {
  async handleCallKaroEvent(req: NextRequest) {
    try {
      const expectedSecret = getEnv().webhookSecret;
      if (expectedSecret) {
        const providedSecret = req.headers.get("x-webhook-secret");
        if (providedSecret !== expectedSecret) {
          throw new HttpError(401, "Invalid webhook secret");
        }
      }

      const payload = webhookEnvelopeSchema.parse(await req.json());

      // Per CallKaro webhook docs, acknowledge unrecognized events gracefully.
      if (payload.event !== "call_ended") {
        return ok({ ignored: true, event: payload.event });
      }

      const data = payload.data as unknown as CallEndedData;
      if (!data.callSid) {
        throw new HttpError(400, "Missing data.callSid in call_ended payload");
      }

      const report = await reportService.ingestCallEnded(data);
      return ok({ received: true, reportId: report.id, callSid: report.callSid });
    } catch (err) {
      return handleControllerError(err);
    }
  }
}

export const webhookController = new WebhookController();
