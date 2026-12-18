import { NextRequest } from "next/server";
import { z } from "zod";
import { created, handleControllerError, ok } from "@/lib/http";
import { callService } from "@/services/call.service";
import { callEventBus } from "@/services/event-bus";

const triggerCallSchema = z.object({
  candidateId: z.string().min(1),
  agentId: z.string().optional(),
  language: z.enum(["en", "hi", "kn", "mr", "ta", "te", "bn", "gu", "ml"]).optional(),
  scheduleAt: z.string().optional(),
  autoResumeOnDrop: z.boolean().optional(),
});

const resumeCallSchema = z.object({
  scheduleAt: z.string().optional(),
});

export class CallController {
  async trigger(req: NextRequest) {
    try {
      const body = triggerCallSchema.parse(await req.json());
      const session = await callService.triggerScreeningCall(body);
      return created(session);
    } catch (err) {
      return handleControllerError(err);
    }
  }

  async resume(req: NextRequest, sessionId: string) {
    try {
      const raw = await req.json().catch(() => ({}));
      const body = resumeCallSchema.parse(raw);
      const session = await callService.resumeDroppedCall({
        sessionId,
        scheduleAt: body.scheduleAt,
      });
      return created(session);
    } catch (err) {
      return handleControllerError(err);
    }
  }

  async stream(req: NextRequest, sessionId: string) {
    try {
      const session = await callService.getSession(sessionId);
      const encoder = new TextEncoder();

      const stream = new ReadableStream({
        start(controller) {
          const send = (event: string, data: unknown) => {
            controller.enqueue(
              encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
            );
          };

          send("snapshot", {
            sessionId: session.id,
            callSid: session.callSid,
            status: session.status,
            timestamp: new Date().toISOString(),
          });

          const unsubscribe = callEventBus.subscribe(sessionId, (evt) => {
            send(evt.type, evt);
          });

          const heartbeat = setInterval(() => {
            controller.enqueue(encoder.encode(": keep-alive\n\n"));
          }, 15000);

          req.signal.addEventListener("abort", () => {
            clearInterval(heartbeat);
            unsubscribe();
            controller.close();
          });
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
        },
      });
    } catch (err) {
      return handleControllerError(err);
    }
  }

  async getSession(sessionId: string) {
    try {
      const session = await callService.getSession(sessionId);
      return ok(session);
    } catch (err) {
      return handleControllerError(err);
    }
  }

  async listSessions(req: NextRequest) {
    try {
      const candidateId = req.nextUrl.searchParams.get("candidateId") ?? undefined;
      const sessions = await callService.listSessions(candidateId);
      return ok(sessions);
    } catch (err) {
      return handleControllerError(err);
    }
  }
}

export const callController = new CallController();
