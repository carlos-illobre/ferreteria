// «Confirmar antes de cobrar» against the real server (CU-09, RF-VE-15): of each person, on every device, on at first.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { SignedInAccount } from "@shared/login/types";
import type { AuditEntrySummary } from "@modules/audit/shared/types";

const choose = ({ request }: TestApp, body: unknown): Promise<Response> =>
  request("/api/settings/chargeAsk", postJson(body));
const asks = async ({ request }: TestApp): Promise<boolean> =>
  ((await (await request("/api/login/account")).json()) as SignedInAccount).asksBeforeCharge;

describe("confirming before charging, chosen", () => {
  it("RF-VE-15: on at first; off and on again as the person says, also on the phone", async () => {
    const app = await testApp();
    expect(await asks(app)).toBe(true);
    expect(await (await choose(app, { isOn: false })).json()).toEqual({ isOn: false });
    expect(await asks(app)).toBe(false);
    await app.db
      .updateTable("session")
      .set({ device: "phone", unlocked_until: "2026-12-17T02:59:00.000Z" })
      .execute();
    expect(await asks(app)).toBe(false);
    await choose(app, { isOn: true });
    expect(await asks(app)).toBe(true);
  });

  it("RF-VE-15: something else is refused, and nothing changes", async () => {
    const app = await testApp();
    expect((await choose(app, { isOn: "no" })).status).toBe(400);
    expect(await asks(app)).toBe(true);
  });

  it("RF-AU-05: it stays in Actividad, before and after", async () => {
    const app = await testApp();
    await choose(app, { isOn: true });
    await choose(app, { isOn: false });
    const entry = (await entriesOf(app.db))[1];
    expect(entry).toMatchObject({
      type: "settings.chargeAskChanged",
      changes: [{ table: "user_charge_ask", kind: "update", fields: { is_on: [1, 0] } }],
    });
    expect(phraseOf(entry as AuditEntrySummary)).toBe("Cambió si confirma antes de cobrar");
  });
});
