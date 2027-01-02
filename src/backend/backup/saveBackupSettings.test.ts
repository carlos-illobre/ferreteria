// CU-20 «cambiar los ajustes», RF-CF-04, RF-US-29, ADR-0048 §8 (plan C16): the settings of the copies are saved for
// everyone within the range of this server's environment, each real change tells everyone with backups.view who
// made it and the value before and after, and the copies' timer arms again with them.
import { afterEach, describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { backupTimer } from "./backupTimer";
import { backupNotices, connectTestApp } from "./connectTestApp";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const save = (values: Record<string, unknown>, headers?: Record<string, string>): RequestInit =>
  postJson({ values }, headers);

const stored = async (test: Awaited<ReturnType<typeof connectTestApp>>["test"]) =>
  test.db
    .selectFrom("param")
    .select(["id", "value_e4"])
    .where("id", "like", "backup%")
    .orderBy("id")
    .execute();

describe("saving the settings of the copies", () => {
  it("RF-CF-04 ADR-0048 §8: the changes are saved, told with who, before and after, and the timer arms again", async () => {
    const { test } = await connectTestApp();
    const rearm = vi.spyOn(backupTimer, "rearm");
    const response = await test.request(
      "/api/backup/settings",
      save({ backupEveryHours: 4, backupClosingCopy: 0, backupKeepDaily: 1, backupKeepWeekly: 1 }),
    );
    expect(response.status).toBe(200);
    const data = (await response.json()) as { settings: { id: string; value: number }[] };
    expect(data.settings).toContainEqual(expect.objectContaining({ id: "backupEveryHours", value: 4 }));
    expect(await stored(test)).toEqual([
      { id: "backupClosingCopy", value_e4: 0 },
      { id: "backupEveryHours", value_e4: 40_000 },
      { id: "backupKeepDaily", value_e4: 10_000 },
    ]);
    expect((await backupNotices(test.db)).sort()).toEqual([
      "Usuario de prueba cambió «Cada cuántas horas se hace una copia» de 8 horas a 4 horas.",
      "Usuario de prueba cambió «Copias diarias que se guardan» de 3 copias a 1 copia.",
      "Usuario de prueba cambió «Hacer la copia de cierre» de sí a no.",
    ]);
    expect(rearm).toHaveBeenCalledOnce();
  });

  it("RF-CF-04: a setting put back to its initial value leaves param; one turned on again says «sí»", async () => {
    const { test } = await connectTestApp();
    await test.request("/api/backup/settings", save({ backupEveryHours: 4, backupSkipUnchanged: 0 }));
    await test.request("/api/backup/settings", save({ backupEveryHours: 8, backupSkipUnchanged: 1 }));
    expect(await stored(test)).toEqual([]);
    expect(await backupNotices(test.db)).toContain(
      "Usuario de prueba cambió «Saltear la copia si no hubo cambios» de no a sí.",
    );
  });

  it.each([
    ["out of this environment's range", { backupEveryHours: 9 }],
    ["one with no field here", { backupDriveTries: 2 }],
  ])("RF-CF-04: a setting %s is refused and nothing is saved", async (_, values) => {
    const { test } = await connectTestApp();
    const response = await test.request("/api/backup/settings", save(values));
    expect(response.status).toBe(400);
    expect(await stored(test)).toEqual([]);
    expect(await backupNotices(test.db)).toEqual([]);
  });

  it("RF-CF-04 ADR-0048 §8: the range is the one of the server's environment (10 years at least in production)", async () => {
    const { test } = await connectTestApp();
    vi.stubEnv("BACKUP_ENVIRONMENT", "produccion");
    expect((await test.request("/api/backup/settings", save({ backupAnnualYears: 5 }))).status).toBe(400);
    vi.stubEnv("BACKUP_ENVIRONMENT", "pruebas");
    expect((await test.request("/api/backup/settings", save({ backupAnnualYears: 5 }))).status).toBe(200);
  });

  it("ADR-0028: the same save sent again with its Idempotency-Key tells once", async () => {
    const { test } = await connectTestApp();
    const headers = { "Idempotency-Key": "guardar-ajustes-1" };
    await test.request("/api/backup/settings", save({ backupEveryHours: 4 }, headers));
    const again = await test.request("/api/backup/settings", save({ backupEveryHours: 4 }, headers));
    expect(again.status).toBe(200);
    expect(await backupNotices(test.db)).toHaveLength(1);
  });

  it("RF-CF-04: a value that did not change saves nothing and tells nothing", async () => {
    const { test } = await connectTestApp();
    await test.request("/api/backup/settings", save({ backupEveryHours: 8 }));
    expect(await backupNotices(test.db)).toEqual([]);
  });

  it("RF-US-19, RF-US-29: it asks for backups.settings, and for a confirmation", async () => {
    const { test } = await connectTestApp();
    await test.db.updateTable("session").set({ confirmed_until: null }).execute();
    const unconfirmed = await test.request("/api/backup/settings", save({ backupEveryHours: 4 }));
    expect(await unconfirmed.json()).toMatchObject({
      code: "confirm_needed",
      permission: "backups.settings",
    });
    await holdOnly(test, ["params.edit"]);
    const forbidden = await test.request("/api/backup/settings", save({ backupEveryHours: 4 }));
    expect(forbidden.status).toBe(403);
    expect(await stored(test)).toEqual([]);
  });

  it("CU-20: without the copies configured there is nothing to save", async () => {
    const { test } = await connectTestApp({}, {});
    expect((await test.request("/api/backup/settings", save({ backupEveryHours: 4 }))).status).toBe(503);
  });
});
