// S5 SRV-2 and SRV-9 over what the activity record cannot hold (ADR-0050 §4, ADR-0052 §4 and §6): a flood of actions that
// change nothing writes as little as any other and hides none of their routes; and an entry lost because the database
// was locked is told once it is back, each one counted, without writing meanwhile.
import type { Context } from "hono";
import { afterEach, expect, it, vi } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import type { AppEnv } from "./appEnv";
import { auditTrouble } from "./auditTrouble";
import { onceDatabaseIsBack } from "./onceDatabaseIsBack";
import { testApp, type TestApp } from "./testApp";

afterEach(() => vi.restoreAllMocks());

const contextOf = ({ db, userId }: TestApp): Context<AppEnv> => {
  const clock = (): Date => new Date("2026-12-16T15:00:00.000Z");
  return { var: { db, clock, session: { userId } } } as unknown as Context<AppEnv>;
};

const stored = async ({ db }: TestApp) => {
  const row = await db.selectFrom("anomaly").select(["type", "occurrences", "data"]).executeTakeFirst();
  return row && [row.type, row.occurrences, (JSON.parse(String(row.data)) as { requests: unknown }).requests];
};

it("S5 SRV-2: past what is counted in an hour of one route nothing is written, but the first of another always is", async () => {
  const app = await testApp();
  const c = contextOf(app);
  const { auditEmptyPerHour: free, anomalyRecordsPerHour: counted } = securityLimits;
  const answers = [];
  for (let n = 0; n < free + counted + 20; n += 1)
    answers.push(await auditTrouble.isTooMany(c, "POST /api/a"));
  await auditTrouble.isTooMany(c, "POST /api/b");
  // Never in Actividad, written here or not.
  expect(answers.filter(Boolean)).toHaveLength(counted + 20);
  expect(await stored(app)).toEqual([
    "auditFlood",
    // The one that goes past the limit is written too.
    counted + 2,
    [
      { where: "POST /api/a", times: counted + 1 },
      { where: "POST /api/b", times: 1 },
    ],
  ]);
});

it("S5 SRV-9: an entry lost with the database locked waits until it is back, each one counted", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const app = await testApp();
  const error = Object.assign(new Error("database is locked"), { code: "SQLITE_BUSY" });
  const lost = { error, type: "sell.charged", where: "POST /api/sell/charge" };
  for (let n = 0; n < 3; n += 1) await auditTrouble.unwritten(contextOf(app), lost);
  expect(await stored(app)).toBeUndefined();
  await onceDatabaseIsBack.tell(app.db);
  expect(await stored(app)).toEqual(["auditUnwritten", 3, [{ where: "POST /api/sell/charge", times: 3 }]]);
});

it("S5 SRV-9: what waits is bounded: past 200 only what already waits is kept up to date", async () => {
  const { db } = await testApp();
  const told: string[] = [];
  const keep = (key: string, text = key): void =>
    onceDatabaseIsBack.keep(db, key, async () => void told.push(text));
  for (let n = 0; n < 201; n += 1) keep(String(n));
  keep("0", "the last of 0");
  await onceDatabaseIsBack.tell(db);
  await onceDatabaseIsBack.tell(db);
  expect([told.length, told[0], told.at(-1)]).toEqual([200, "the last of 0", "199"]);
});
