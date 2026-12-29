// «Seguir vendiendo sin internet» against the real server (CU-25, RF-SC-02, RF-SC-11): of each person, only on the computer, and
// with the hours of Administración.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { SignedInAccount } from "@shared/login/types";
import type { AuditEntrySummary } from "@modules/audit/shared/types";

const choose = ({ request }: TestApp, isOn: boolean): Promise<Response> =>
  request("/api/settings/offline", postJson({ isOn }));
const offlineNow = async ({ request }: TestApp): Promise<SignedInAccount["offline"]> =>
  ((await (await request("/api/login/account")).json()) as SignedInAccount).offline;

describe("selling without internet, chosen", () => {
  it("RF-SC-02: on at first on the computer; off and on again as the person says", async () => {
    const app = await testApp();
    expect(await offlineNow(app)).toEqual({ isOn: true, hours: 12 });
    expect(await (await choose(app, false)).json()).toEqual({ isOn: false });
    expect(await offlineNow(app)).toEqual({ isOn: false, hours: 12 });
    await choose(app, true);
    expect(await offlineNow(app)).toEqual({ isOn: true, hours: 12 });
  });

  it("RF-SC-02: never on the phone, whatever was chosen for the computer", async () => {
    const app = await testApp();
    await choose(app, true);
    await app.db
      .updateTable("session")
      .set({ device: "phone", unlocked_until: "2026-12-17T02:59:00.000Z" })
      .execute();
    expect((await offlineNow(app)).isOn).toBe(false);
  });

  it("RF-SC-11: the hours are the ones of Administración", async () => {
    const app = await testApp();
    const updated_at = "2026-12-16T15:00:00.000Z";
    await app.db.insertInto("param").values({ id: "offlineHours", value_e4: 50_000, updated_at }).execute();
    expect((await offlineNow(app)).hours).toBe(5);
  });

  it("RF-AU-05: it stays in Actividad, before and after", async () => {
    const app = await testApp();
    await choose(app, true);
    await choose(app, false);
    const entry = (await entriesOf(app.db))[1];
    expect(entry).toMatchObject({
      type: "settings.offlineChanged",
      changes: [{ table: "user_offline", kind: "update", fields: { is_on_computer: [1, 0] } }],
    });
    expect(phraseOf(entry as AuditEntrySummary)).toBe("Cambió si vende sin internet");
  });
});
