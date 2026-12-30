// Saving the shop's hours against the real server (RF-CF-04, ADR-0048 §6 and §11.10).
import { describe, expect, it, vi } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { noticesOf } from "@backend/app/noticesOf";
import { postJson } from "@backend/app/postJson";
import { shopHoursChanged } from "@backend/app/shopHoursChanged";
import { testApp, type TestApp } from "@backend/app/testApp";
import { initialShopHours, type ShopHours } from "@shared/shopHours/shopHours";

const saturday: ShopHours = [...initialShopHours.slice(0, 5), { opens: 540, closes: 780 }, null];

const save = (app: TestApp, days: unknown): Promise<Response> =>
  app.request("/api/admin/shopHours", postJson({ days }));
const saveChanged = (app: TestApp, changed: unknown): Promise<Response> =>
  app.request("/api/admin/shopHours", postJson({ changed }));
const shown = async ({ request }: TestApp): Promise<unknown> =>
  ((await (await request("/api/admin/admin")).json()) as { shopHours: unknown }).shopHours;
const stored = ({ db }: TestApp): Promise<unknown[]> =>
  db.selectFrom("param").select(["id", "value_e4"]).orderBy("id").execute();
const notices = async ({ db }: TestApp): Promise<string[]> =>
  (
    await noticesOf(db, {
      permissions: new Set(["backups.manage"]),
      now: new Date("2026-12-16T16:00:00.000Z"),
      places: ["backups"],
    })
  ).map(({ text }) => text);

describe("saving the shop's hours", () => {
  it("RF-CF-04: with nothing saved, Administración shows Monday to Friday from 9 to 17 and nothing is stored", async () => {
    const app = await testApp();
    expect(await shown(app)).toEqual(initialShopHours);
    expect(await stored(app)).toEqual([]);
  });

  it("RF-CF-04: the seven days, as an app opened before sends them, apply to everyone; only what differs from the initial hours is stored", async () => {
    const app = await testApp();
    const response = await save(app, saturday);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(saturday);
    expect(await shown(app)).toEqual(saturday);
    expect(await stored(app)).toEqual([
      { id: "shopCloses5", value_e4: 7_800_000 },
      { id: "shopOpens5", value_e4: 5_400_000 },
    ]);
  });

  it("RF-CF-04: only the day sent changes; one that somebody else changed meanwhile stays", async () => {
    const app = await testApp();
    await saveChanged(app, [{ day: 5, opening: { opens: 540, closes: 780 } }]);
    const response = await saveChanged(app, [{ day: 0, opening: null }]);
    expect(await response.json()).toEqual([null, ...saturday.slice(1)]);
    expect(await shown(app)).toEqual([null, ...saturday.slice(1)]);
    expect((await notices(app)).join()).toContain(
      "de lunes a viernes de 9 a 17 y sábado de 9 a 13 a martes a viernes de 9 a 17 y sábado de 9 a 13.",
    );
  });

  it.each([
    ["a day that does not exist", [{ day: 7, opening: null }]],
    ["closing before opening", [{ day: 0, opening: { opens: 600, closes: 540 } }]],
  ])("RF-CF-04: %s among the days changed is rejected and nothing changes", async (_case, changed) => {
    const app = await testApp();
    expect((await saveChanged(app, changed)).status).toBe(400);
    expect(await stored(app)).toEqual([]);
  });

  it("RF-AU-05: each day changed is noted in the activity, and only those", async () => {
    const app = await testApp();
    await saveChanged(app, [
      { day: 0, opening: { opens: 510, closes: 1020 } },
      { day: 5, opening: { opens: 540, closes: 780 } },
    ]);
    const [entry] = await entriesOf(app.db);
    expect(entry?.changes.map(({ key }) => key?.id).sort()).toEqual([
      "shopCloses5",
      "shopOpens0",
      "shopOpens5",
    ]);
  });

  it("RF-CF-09: once saved, whoever follows the hours hears it and reads the new ones", async () => {
    const app = await testApp();
    const heard: unknown[] = [];
    shopHoursChanged.listen(async () => heard.push(await stored(app)));
    await save(app, saturday);
    await vi.waitFor(() => expect(heard).toHaveLength(1));
    expect(heard[0]).toHaveLength(2);
  });

  it("RF-CF-04: back to the initial hours, param is empty again", async () => {
    const app = await testApp();
    await save(app, saturday);
    await save(app, initialShopHours);
    expect(await stored(app)).toEqual([]);
  });

  it("ADR-0048 §11.10: the change leaves the notice with who and the hours before and after", async () => {
    const app = await testApp();
    await app.db.updateTable("authorized_user").set({ name: "Usuario de prueba" }).execute();
    await save(app, saturday);
    expect(await notices(app)).toEqual([
      "Usuario de prueba cambió el horario del local de lunes a viernes de 9 a 17 a lunes a viernes de 9 a 17 y sábado de 9 a 13.",
    ]);
  });

  it("ADR-0047 §9: someone without a Google name is «Alguien», never their email", async () => {
    const app = await testApp();
    await save(app, [null, ...initialShopHours.slice(1)]);
    expect(await notices(app)).toEqual([
      "Alguien cambió el horario del local de lunes a viernes de 9 a 17 a martes a viernes de 9 a 17.",
    ]);
  });

  it("ADR-0048 §11.10: saving the same hours again leaves no notice", async () => {
    const app = await testApp();
    await save(app, initialShopHours);
    expect(await notices(app)).toEqual([]);
  });

  it.each([
    ["RF-CF-04: six days", initialShopHours.slice(1)],
    ["RF-CF-04: closing before opening", [{ opens: 600, closes: 540 }, ...initialShopHours.slice(1)]],
    ["RF-CF-04: a time off the half hours", [{ opens: 545, closes: 600 }, ...initialShopHours.slice(1)]],
  ])("%s is rejected and nothing changes", async (_case, days) => {
    const app = await testApp();
    expect((await save(app, days)).status).toBe(400);
    expect(await stored(app)).toEqual([]);
    expect(await notices(app)).toEqual([]);
  });

  it("ADR-0028: the same Idempotency-Key saves once and answers the same", async () => {
    const app = await testApp();
    const init = (): RequestInit => postJson({ days: saturday }, { "Idempotency-Key": "same-key" });
    const first = await app.request("/api/admin/shopHours", init());
    const second = await app.request("/api/admin/shopHours", init());
    expect(await second.json()).toEqual(await first.json());
    expect(await notices(app)).toHaveLength(1);
  });
});
