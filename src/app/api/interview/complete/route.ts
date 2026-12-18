import { NextRequest } from "next/server";
import { z } from "zod";
import { handleControllerError, ok } from "@/lib/http";
import { interviewService } from "@/services/interview.service";

export const runtime = "nodejs";

const completeSchema = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string(),
    }),
  ),
  dropped: z.boolean().optional(),
  durationSec: z.number().int().nonnegative().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = completeSchema.parse(await req.json());
    const report = await interviewService.completeWebSession(body);
    return ok(report);
  } catch (err) {
    return handleControllerError(err);
  }
}
