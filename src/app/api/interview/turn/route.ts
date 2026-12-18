import { NextRequest } from "next/server";
import { z } from "zod";
import { handleControllerError } from "@/lib/http";
import { interviewService } from "@/services/interview.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const turnSchema = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      }),
    )
    .max(50),
});

export async function POST(req: NextRequest) {
  try {
    const body = turnSchema.parse(await req.json());
    const stream = await interviewService.streamTurn(body);
    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    return handleControllerError(err);
  }
}
