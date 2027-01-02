// RF-CF-33, ADR-0048 §20: a start with a recovered copy that fails or never ends leaves the process, so the next one goes back; and how the
// server ends for it: in order, or anyway.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { databaseOrder } from "@backend/db/databaseOrder";
import { maintenance } from "./maintenance";
import { restartCode, serverRestart } from "./serverRestart";
import { startRecovering } from "./startRecovering";
import { tempFolder } from "./tempFolder";
import { testApp } from "./testApp";

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  serverRestart.use(null);
  maintenance.end();
});

const ordered = (): string => {
  const dbFile = join(tempFolder(), "data", "tienda.db");
  mkdirSync(join(dbFile, ".."));
  writeFileSync(dbFile, "la de antes");
  writeFileSync(databaseOrder.open(dbFile), "la copia");
  databaseOrder.give(dbFile, { before: "tienda.db.before-20261216T150000Z", about: null });
  return dbFile;
};

it("RF-CF-33: one that answers is settled, and its time no longer counts", async () => {
  const dbFile = ordered();
  const exit = vi.fn();
  expect(await startRecovering({ dbFile, exit, start: async () => "servidor" })).toBe("servidor");
  await vi.advanceTimersByTimeAsync(600_000);
  expect([exit.mock.calls, databaseOrder.take(dbFile)]).toEqual([[], null]);
});

it("RF-CF-33: one that hangs ends the process with an error; without a copy to try, a slow start goes on", async () => {
  const dbFile = ordered();
  const exit = vi.fn();
  const start = (): Promise<never> => new Promise(() => undefined);
  void startRecovering({ dbFile, exit, start });
  void startRecovering({ dbFile: join(tempFolder(), "otra.db"), exit, start });
  await vi.advanceTimersByTimeAsync(600_000);
  expect(exit.mock.calls).toEqual([[1]]);
  expect(databaseOrder.take(dbFile)).toBe("back");
});

it("RF-CF-33: the server ends in order; if that fails or takes long, it ends anyway", async () => {
  const exit = vi.fn();
  await expect(serverRestart.now()).rejects.toThrow("Nobody restarts");
  for (const close of [
    async () => undefined,
    async () => Promise.reject(new Error("no cierra")),
    () => new Promise<void>(() => undefined),
  ]) {
    serverRestart.use({ close, exit });
    const ending = serverRestart.now();
    await vi.advanceTimersByTimeAsync(6_000);
    await ending;
  }
  expect(exit.mock.calls).toEqual([[restartCode], [restartCode], [restartCode]]);
});

it("RF-CF-33: while a copy is put in place nothing is written, reading goes on and the health says so", async () => {
  vi.useRealTimers();
  const app = await testApp();
  maintenance.begin();
  const refused = await app.request("/api/settings/look", { method: "POST" });
  expect([refused.status, ((await refused.json()) as { code: string }).code]).toEqual([503, "recovering"]);
  expect((await app.request("/api/backup/backups")).status).toBe(200);
  expect(await (await app.request("/api/health")).json()).toEqual({ version: "test", isRecovering: true });
  maintenance.end();
  expect((await app.request("/api/settings/look", { method: "POST" })).status).not.toBe(503);
});
