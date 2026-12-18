import { NextRequest } from "next/server";
import { webhookController } from "@/controllers/webhook.controller";

export async function POST(req: NextRequest) {
  return webhookController.handleCallKaroEvent(req);
}
