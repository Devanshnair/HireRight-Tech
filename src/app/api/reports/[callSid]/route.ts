import { NextRequest } from "next/server";
import { reportController } from "@/controllers/report.controller";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ callSid: string }> }
) {
  const { callSid } = await context.params;
  return reportController.getByCallSid(callSid);
}
