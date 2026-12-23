// RF-CF-12, RF-CF-13, RF-CF-20, CU-20 «ver el estado» (plan C16): the record of the operations of the copies, newest
// first, with when each started and its result; a failure or an alert says why in plain words, and a copy without
// changes since which one.
import { afterEach, describe, expect, it, vi } from "vitest";
import { addRun, screenData } from "./backupScreenFixtures";
import { connectTestApp } from "./connectTestApp";
import { connectThroughGoogle } from "./driveConnectFixtures";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

// Wednesday 16/12/2026 at 12:00 in Argentina (testApp's clock): yesterday and the day before, in UTC.
const yesterday = (time: string): string => `2026-12-15T${time}:00.000Z`;

const connected = async (): Promise<Awaited<ReturnType<typeof connectTestApp>>> => {
  const connect = await connectTestApp();
  await connectThroughGoogle(connect.test, connect.google);
  return connect;
};

describe("the record of the operations", () => {
  it("RF-CF-12 RF-CF-20: newest first, each with when and its result; a failure or an alert says why in plain words", async () => {
    const { test } = await connected();
    await addRun(test.db, { started_at: yesterday("14:00") });
    await addRun(test.db, { started_at: yesterday("16:00"), status: "unchanged", size_bytes: null });
    await addRun(test.db, {
      operation: "test",
      copy_kind: null,
      started_at: yesterday("21:00"),
      finished_at: yesterday("21:04"),
    });
    await addRun(test.db, { started_at: "2026-12-16T12:00:00.000Z", status: "unchanged", size_bytes: null });
    await addRun(test.db, {
      started_at: "2026-12-16T14:00:00.000Z",
      status: "failed",
      size_bytes: null,
      reason: "unreachable",
      reason_params: "{}",
    });
    await addRun(test.db, {
      operation: "alert",
      copy_kind: null,
      started_at: "2026-12-16T14:00:30.000Z",
      reason: "uncopiedChanges",
      reason_params: JSON.stringify({ hours: 7 }),
    });
    const data = await screenData(test);
    expect(data.runs.map(({ operation, status, when, text }) => [operation, status, when, text])).toEqual([
      ["alert", "done", "Hoy, 11:00", "Hay cambios sin copiar desde hace 7 horas."],
      ["copy", "failed", "Hoy, 11:00", "No se pudo llegar a Google Drive."],
      ["copy", "unchanged", "Hoy, 09:00", "Sin cambios desde la copia del 15/12, 11:00"],
      ["test", "done", "Ayer, 18:00", null],
      ["copy", "unchanged", "Ayer, 13:00", "Sin cambios desde la copia de las 11:00"],
      ["copy", "done", "Ayer, 11:00", null],
    ]);
    expect(data.lastCopy).toMatchObject({ status: "failed", text: "No se pudo llegar a Google Drive." });
    expect(data.lastTest).toMatchObject({ operation: "test", when: "Ayer, 18:00", durationMs: 240_000 });
    // RF-CF-13: since the last good copy ended, yesterday at 11:01, counted now.
    expect(data.uncopiedHours).toBe(24);
  });

  it("RF-CF-20: a test still running has no duration; a copy without changes and none before says so", async () => {
    const { test } = await connected();
    await addRun(test.db, { started_at: yesterday("14:00"), status: "unchanged", size_bytes: null });
    await addRun(test.db, {
      operation: "test",
      copy_kind: null,
      status: "running",
      busy: 1,
      started_at: "2026-12-16T14:59:00.000Z",
      finished_at: null,
    });
    const data = await screenData(test);
    expect(data.lastTest).toMatchObject({ status: "running", durationMs: null });
    expect(data.runs.at(-1)?.text).toBe("Sin cambios desde la última copia");
    expect(data.uncopiedHours).toBeNull();
  });

  it("ADR-0046: a reason this version does not know, or its parameters out of shape, say nothing instead of breaking", async () => {
    const { test } = await connected();
    await addRun(test.db, {
      started_at: yesterday("14:00"),
      status: "failed",
      reason: "unknownReason",
      reason_params: "{}",
    });
    await addRun(test.db, {
      started_at: yesterday("15:00"),
      status: "failed",
      reason: "testSlow",
      reason_params: "{}",
    });
    expect((await screenData(test)).runs.map(({ text }) => text)).toEqual([null, null]);
  });

  it("RF-CF-20: only the last 20 operations", async () => {
    const { test } = await connected();
    for (let hour = 10; hour < 32; hour += 1)
      await addRun(test.db, {
        started_at: new Date(Date.parse(yesterday("00:00")) - hour * 3_600_000).toISOString(),
      });
    expect((await screenData(test)).runs).toHaveLength(20);
  });
});
