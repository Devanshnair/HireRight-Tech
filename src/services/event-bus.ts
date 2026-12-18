import type { CallStreamEvent } from "@/types/candidate";

type Listener = (event: CallStreamEvent) => void;

/**
 * In-memory pub/sub bus for streaming call lifecycle and transcript events
 * to connected Next.js SSE clients (/api/calls/[id]/stream).
 */
class CallEventBus {
  private readonly listeners = new Map<string, Set<Listener>>();

  subscribe(sessionId: string, listener: Listener): () => void {
    const set = this.listeners.get(sessionId) ?? new Set<Listener>();
    set.add(listener);
    this.listeners.set(sessionId, set);

    return () => {
      set.delete(listener);
      if (set.size === 0) {
        this.listeners.delete(sessionId);
      }
    };
  }

  publish(event: CallStreamEvent): void {
    const targets = this.listeners.get(event.sessionId);
    if (!targets) return;
    for (const listener of targets) {
      try {
        listener(event);
      } catch {
        // Isolate subscriber errors so one closed stream never affects others.
      }
    }
  }
}

export const callEventBus = new CallEventBus();
