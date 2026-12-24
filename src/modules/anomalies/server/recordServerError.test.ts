// RF-AN-05, RF-AN-06: an unexpected error of the server is one anomaly per signature that counts, without a user,
// with where as declared, its message through redactText and only its own frames, relative to the server's folder;
// never the body, the query, the headers, the session nor an email. It never throws, also with a broken database.
import { describe, expect, it } from "vitest";
import { anomalyTestDb, at, emptyDb, errorSetup, errorWatcher, testSetup } from "./anomaliesFixtures";
import { listAnomalies } from "./listAnomalies";
import { markReviewed } from "./markReviewed";
import { recordServerError } from "./recordServerError";
import { createReportLimiter } from "./reportLimiter";

const failure = (message: string, fn = "charge"): Error => {
  const error = new TypeError(message);
  error.stack = [
    `TypeError: ${message}`,
    `    at ${fn} (${process.cwd()}/dist/server.js:10:5)`,
    `    at total (${process.cwd()}/dist/server.js:20:7)`,
    "    at dispatch (/srv/app/node_modules/hono/dist/compose.js:30:1)",
    "    at process.processTicksAndRejections (node:internal/process/task_queues:95:5)",
    "    at file:///opt/elsewhere/boot.js:1:1",
  ].join("\n");
  return error;
};

const charge = {
  where: "POST /api/sell/charge",
  version: "1.4.0",
  status: 500,
  limiter: createReportLimiter(),
};
const shown = async (db: Awaited<ReturnType<typeof anomalyTestDb>>) =>
  (await listAnomalies(db, errorSetup(), errorWatcher())).map(
    ({ kind, subject, userId, occurrences, data }) => ({
      kind,
      subject,
      userId,
      occurrences,
      data,
    }),
  );

describe("recordServerError", () => {
  it("RF-AN-05: keeps where, the name, the redacted message, its own frames and the version, without a user", async () => {
    const db = await anomalyTestDb();
    const error = failure('No customer "Juan" for usuario1@ejemplo.com, id 123456');
    await recordServerError(db, errorSetup(), { ...charge, error, now: at("10:00") });
    expect(await shown(db)).toEqual([
      {
        kind: "serverError",
        subject: "POST /api/sell/charge",
        userId: null,
        occurrences: 1,
        data: {
          where: "POST /api/sell/charge",
          name: "TypeError",
          message: 'No customer "…" for …, id …',
          frames: [
            { file: "dist/server.js", fn: "charge" },
            { file: "dist/server.js", fn: "total" },
            { file: "boot.js", fn: "<anonymous>" },
          ],
          version: "1.4.0",
          status: 500,
        },
      },
    ]);
  });

  it("RF-AN-06: the same signature adds to the open one; another place opens its own; reviewed, it opens again", async () => {
    const db = await anomalyTestDb();
    const record = (error: Error, time: string, where = charge.where) =>
      recordServerError(db, errorSetup(), { ...charge, where, error, now: at(time) });
    await record(failure("Item 1 missing"), "10:00");
    await record(failure("Item 2 missing"), "10:05");
    await record(failure("Item 2 missing", "refund"), "10:10");
    await record(failure("Item 2 missing"), "10:15", "GET /api/product/:id");
    expect((await shown(db)).map(({ subject, occurrences }) => [subject, occurrences])).toEqual([
      ["GET /api/product/:id", 1],
      ["POST /api/sell/charge", 1],
      ["POST /api/sell/charge", 2],
    ]);
    const [, , first] = await listAnomalies(db, errorSetup(), errorWatcher());
    const review = { id: first?.id ?? "", comment: "Fixed", viewer: errorWatcher(), now: at("11:00") };
    await db.transaction().execute((trx) => markReviewed(trx, errorSetup(), review));
    await record(failure("Item 3 missing"), "12:00");
    expect((await shown(db)).map(({ occurrences }) => occurrences)).toEqual([1, 1, 1, 2]);
  });

  it("RF-AN-05: something thrown that is not an Error is kept by its type, without frames", async () => {
    const db = await anomalyTestDb();
    await recordServerError(db, errorSetup(), { ...charge, error: "disk 98765 full", now: at("10:00") });
    expect((await shown(db))[0]?.data).toMatchObject({ name: "string", message: "disk … full", frames: [] });
  });

  it("RF-AN-05: lines of the message that look like the stack's are never kept, nor a name with data", async () => {
    const db = await anomalyTestDb();
    const forged = failure("Bad row\n    at Juan Pérez (/clientes/juan.txt:1:1)");
    forged.name = "Error of usuario1@ejemplo.com";
    await recordServerError(db, errorSetup(), { ...charge, error: forged, now: at("10:00") });
    const reworded = failure("Bad row\n    at Ana Gómez (/clientes/ana.txt:1:1)");
    reworded.message = "Another message";
    await recordServerError(db, errorSetup(), { ...charge, error: reworded, now: at("10:01") });
    const kept = (await shown(db)).map(({ data }) => data as { name: string; frames: { fn: string }[] });
    expect(kept.map(({ name, frames }) => [name, frames.map(({ fn }) => fn)])).toEqual([
      ["TypeError", []],
      ["Error of …", ["charge", "total", "<anonymous>"]],
    ]);
  });

  it("RF-AN-05: an error in a flood stops being written past its limit an hour; another one is still kept", async () => {
    const db = await anomalyTestDb();
    const limiter = createReportLimiter();
    const record = (fn: string, time: string) =>
      recordServerError(db, errorSetup(), { ...charge, limiter, error: failure("boom", fn), now: at(time) });
    for (let index = 0; index < 40; index++) await record("flooded", "10:00");
    await record("quiet", "10:00");
    const counts = async () => (await shown(db)).map(({ occurrences }) => occurrences).sort();
    expect(await counts()).toEqual([1, 30]);
    await record("flooded", "11:00");
    expect(await counts()).toEqual([1, 31]);
  });

  it("RF-AN-01: it never throws: a broken database, no table or a host without the generic kinds", async () => {
    const broken = await anomalyTestDb();
    await broken.destroy();
    const event = { ...charge, error: failure("boom"), now: at("10:00") };
    await expect(recordServerError(broken, errorSetup(), event)).resolves.toBeUndefined();
    await expect(recordServerError(emptyDb(), errorSetup(), event)).resolves.toBeUndefined();
    const db = await anomalyTestDb();
    await recordServerError(db, testSetup(), event);
    expect(await shown(db)).toEqual([]);
  });
});
