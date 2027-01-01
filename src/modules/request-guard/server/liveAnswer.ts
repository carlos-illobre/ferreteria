// An action told while it is done (ADR-0054 §8), in the answer of its own request: for a write that accepts an event stream, the
// request goes through the whole chain again as any other, with `tell` in its bindings. If the action tells something, what it
// tells goes out at once and its answer last; if it tells nothing (it was refused, or it was already done), its answer goes as
// it is, with its status. So every check, the saved answer of the Idempotency-Key and the client that does not ask for it stay
// the same, and an action whose client left goes on to its end: its answer waits under its key.
// Mount it before anything that reads the request.
import type { Env, Hono, MiddlewareHandler } from "hono";
import { liveType, type LiveEvent } from "../shared/liveEvents";
import { isRead } from "./isRead";

export interface LiveBindings {
  // What the action wants seen now, as JSON; absent when nobody asked.
  tell?: (told: unknown) => void;
}

interface Live {
  response: Response;
  send: (event: LiveEvent) => void;
  end: () => void;
}

const openLive = (): Live => {
  const encoder = new TextEncoder();
  let to: ReadableStreamDefaultController<Uint8Array> | null = null;
  const stream = new ReadableStream<Uint8Array>({
    start: (controller) => void (to = controller),
    // Whoever saw it left.
    cancel: () => void (to = null),
  });
  return {
    // no-transform: a proxy that compressed it would hold it back until it had enough.
    response: new Response(stream, {
      headers: { "Content-Type": liveType, "Cache-Control": "private, no-store, no-transform" },
    }),
    send: (event) => to?.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)),
    end: () => to?.close(),
  };
};

export const liveAnswer =
  <E extends Env & { Bindings: LiveBindings }>(app: Hono<E>): MiddlewareHandler<E> =>
  (c, next) => {
    const bindings = c.env as LiveBindings | undefined;
    const isAsked = !isRead(c.req.method) && c.req.header("Accept") === liveType;
    if (!isAsked || bindings?.tell) return next();
    return new Promise<Response>((resolve, reject) => {
      let live: Live | null = null;
      const tell = (told: unknown): void => {
        live ??= openLive();
        resolve(live.response);
        live.send({ told });
      };
      const answer = async (): Promise<void> => {
        const made = await app.fetch(c.req.raw, { ...bindings, tell });
        if (!live) return resolve(made);
        live.send({ answer: { status: made.status, body: await made.text() } });
      };
      // Without its answer the stream was cut: the client knows it does not know.
      void answer()
        .catch(reject)
        .finally(() => live?.end());
    });
  };
