// A start task that fails goes to Anomalías (RF-AN-05, ADR-0041 §2, ADR-0052 §4), before and after listening.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { openDatabase } from "@backend/db/dialect";
import { storedFailures } from "./failuresFixtures";
import type { FeatureModules } from "./featureModules";
import { startServer } from "./startServer";

const configOf = (dbFile: string) => ({
  ...{ host: "127.0.0.1", port: 0, socket: undefined, dbFile },
  ...{ staticDir: tmpdir(), version: "abc123" },
});
const dataFile = (): string => join(mkdtempSync(join(tmpdir(), "ferrebress-")), "data", "ferrebress.db");

const modulesWith = (onStart: FeatureModules["onStart"]): FeatureModules => ({
  ...{ routes: {}, publicRoutes: {} },
  onStart,
});

// Read once the server let its database go.
const failuresIn = async (dbFile: string) => {
  const db = openDatabase(dbFile);
  const failures = await storedFailures({ db });
  await db.destroy();
  return failures;
};

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

it("RF-AN-05, ADR-0041 §2: one that stops the start is left in Anomalías", async () => {
  const dbFile = dataFile();
  const onStart = async (): Promise<void> => {
    throw new Error("bad setting");
  };
  const modules = modulesWith({ "../broken/onStart.ts": { onStart } });
  await expect(startServer(configOf(dbFile), modules, () => new Date())).rejects.toThrow("bad setting");
  expect(await failuresIn(dbFile)).toMatchObject([
    { type: "serverError", data: { where: "tarea al arrancar: broken", message: "bad setting" } },
  ]);
});

it("RF-AN-05, S3 SRV-4: one that fails after listening goes to Anomalías before the next one runs", async () => {
  const dbFile = dataFile();
  let reached = (): void => undefined;
  const isReached = new Promise<void>((done) => (reached = done));
  const modules = modulesWith({
    "../failing/onStart.ts": { onStart: async () => () => Promise.reject(new Error("GitHub no contesta")) },
    "../next/onStart.ts": { onStart: async () => async () => reached() },
  });
  const server = await startServer(configOf(dbFile), modules, () => new Date());
  await isReached;
  await server.close();
  expect(await failuresIn(dbFile)).toMatchObject([
    { type: "serverError", data: { where: "tarea al arrancar: failing", message: "GitHub no contesta" } },
  ]);
});
