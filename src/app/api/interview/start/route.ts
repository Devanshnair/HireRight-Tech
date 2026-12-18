import { NextRequest } from "next/server";
import { z } from "zod";
import { handleControllerError, created } from "@/lib/http";
import { interviewService } from "@/services/interview.service";

export const runtime = "nodejs";

const startSchema = z.object({
  candidateId: z.string().min(1, "candidateId is required"),
  resumeFromSessionId: z.string().min(1).optional(),
  language: z.enum(["en", "hi"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = startSchema.parse(await req.json());
    const result = await interviewService.startWebSession(body);
    return created(result);
  } catch (err) {
    return handleControllerError(err);
  }
}
