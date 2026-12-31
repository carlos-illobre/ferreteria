// ADR-0054 §8: an action told while it is done, in the invented host: what it tells and its answer last, the same as without
// being seen; a client that did not ask, a refusal and a repeated key, as always; one that left, and one whose answer broke.
import { Hono } from "hono";
import { expect, it, vi } from "vitest";
import { liveType } from "../shared/liveEvents";
import { ApiError } from "./apiError";
import type { RequestGuardEnv } from "./bodyLimit";
import { guardTestDb, testHost, userHeader } from "./guardFixtures";
import { createIdempotency } from "./idempotency";
import { liveAnswer, type LiveBindings } from "./liveAnswer";
import type { IdempotencyTables } from "./tables";
import type { Kysely } from "kysely";

type HostEnv = RequestGuardEnv & { Bindings: LiveBindings };

interface Host {
  app: Hono<HostEnv>;
  db: Kysely<IdempotencyTables>;
  runs: () => number;
  // The action under way goes on.
  goOn: () => void;
  ask: (path: string, init?: { method?: string; accept?: string; key?: string }) => Promise<Response>;
}

const host = async (): Promise<Host> => {
  const db = await guardTestDb();
  const app = testHost() as unknown as Hono<HostEnv>;
  let runs = 0;
  let goOn = (): void => undefined;
  const isFree = new Promise<void>((resolve) => (goOn = resolve));
  app.use(liveAnswer(app));
  app.use(
    createIdempotency<HostEnv>({
      dbOf: () => db,
      userIdOf: (c) => String(c.req.header(userHeader)),
      nowOf: () => new Date("2026-12-16T15:00:00.000Z"),
    }),
  );
  app.all("/count", async (c) => {
    runs += 1;
    const { length } = await c.req.text();
    c.env?.tell?.({ n: 1 });
    c.env?.tell?.("dos\n\n");
    await isFree;
    return c.json({ length });
  });
  app.post("/halfway", (c) => {
    c.env.tell?.(1);
    throw new ApiError(502, "broken", "It broke.");
  });
  app.post("/refused", () => {
    throw new ApiError(409, "not_now", "Not now.");
  });
  const ask: Host["ask"] = async (path, init) => {
    const { method, accept, key } = { method: "POST", accept: liveType, key: "k1", ...init };
    const headers = { Accept: accept, "Idempotency-Key": key, [userHeader]: "ana" };
    return app.request(path, { method, ...(method === "POST" && { body: "hola" }), headers });
  };
  return { app, db, runs: () => runs, goOn: () => goOn(), ask };
};

const events = (text: string): unknown[] =>
  text
    .split("\n\n")
    .filter(Boolean)
    .map((event) => JSON.parse(event.replace("data: ", "")) as unknown);

it("ADR-0054 §8: what it tells goes out before it ends, and its answer last, kept under its key", async () => {
  const { ask, goOn, runs } = await host();
  const response = await ask("/count");
  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toBe(liveType);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store, no-transform");
  const reader = (response.body as ReadableStream<Uint8Array>).getReader();
  const decoder = new TextDecoder();
  const next = async (): Promise<unknown[]> => events(decoder.decode((await reader.read()).value));
  expect([await next(), await next()]).toEqual([[{ told: { n: 1 } }], [{ told: "dos\n\n" }]]);
  goOn();
  expect(await next()).toEqual([{ answer: { status: 200, body: '{"length":4}' } }]);
  expect((await reader.read()).done).toBe(true);
  // Done already, there is nothing to see.
  const again = await ask("/count");
  expect([again.headers.get("Content-Type"), await again.json()]).toEqual([
    "application/json",
    { length: 4 },
  ]);
  expect(runs()).toBe(1);
});

it("ADR-0054 §8: whoever does not ask for it, or only reads, gets the answer of always", async () => {
  const { ask, goOn } = await host();
  goOn();
  const plain = await ask("/count", { accept: "*/*" });
  expect(await plain.json()).toEqual({ length: 4 });
  expect(await (await ask("/count", { method: "GET" })).json()).toEqual({ length: 0 });
});

it("ADR-0054 §8: refused before it told anything, with its status; halfway, its failure comes last", async () => {
  const { ask } = await host();
  const refused = await ask("/refused");
  expect([refused.status, await refused.json()]).toEqual([409, { code: "not_now", message: "Not now." }]);
  const body = JSON.stringify({ code: "broken", message: "It broke." });
  expect(events(await (await ask("/halfway", { key: "k2" })).text())).toEqual([
    { told: 1 },
    { answer: { status: 502, body } },
  ]);
});

it("ADR-0028 §6: whoever saw it left: it goes on to its end, and a retry gets its answer", async () => {
  const { ask, goOn, runs } = await host();
  await (await ask("/count")).body?.cancel();
  expect(await (await ask("/count")).json()).toMatchObject({ code: "idempotency_in_progress" });
  goOn();
  await vi.waitFor(async () => expect(await (await ask("/count")).json()).toEqual({ length: 4 }));
  expect(runs()).toBe(1);
});

it("ADR-0054 §8: an answer that could not be made leaves the stream without one", async () => {
  const app = new Hono<HostEnv>();
  app.use(liveAnswer(app));
  app.onError(() => {
    throw new Error("Not even the error.");
  });
  app.post("/", async (c) => {
    c.env.tell?.(1);
    await Promise.resolve();
    throw new Error("Broken.");
  });
  const response = await app.request("/", { method: "POST", headers: { Accept: liveType } });
  expect(events(await response.text())).toEqual([{ told: 1 }]);
});
