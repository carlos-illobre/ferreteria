// The prices approved by «Cobrar» against the real server (RF-PR-13, ADR-0027 §3): a list that changes a price in
// the seconds the charge waits for «Deshacer» does not block it; it is charged as shown, with an anomaly. Only the
// server's own approval of exactly those lines, not expired, does that.
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { ChargeLine, ChargeSale, PriceCheck } from "@shared/sell/types";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { ids, line, sale } from "./sellFixtures";

const approvalOf = async (app: TestApp, lines: ChargeLine[]): Promise<string | null> =>
  ((await (await app.request("/api/sell/checkPrices", postJson({ lines }))).json()) as PriceCheck).approval;
const charge = (app: TestApp, body: ChargeSale, headers: Record<string, string> = {}) =>
  app.request("/api/sell/charge", postJson(body, headers));
const raiseWrench = ({ db }: TestApp) =>
  db.updateTable("product").set({ list_price_e4: 99_850_000 }).where("id", "=", ids.wrench).execute();
const anomalies = ({ db }: TestApp) =>
  db.selectFrom("anomaly").select(["type", "data"]).where("type", "!=", "cashAutoOpened").execute();
const sales = ({ db }: TestApp) => db.selectFrom("sale").select("total_cents").execute();

const tampered = (approval: string): string => {
  const [payload = "", signature = ""] = approval.split(".");
  const approved = JSON.parse(Buffer.from(payload, "base64url").toString()) as { lines: [string, number][] };
  approved.lines[0] = [ids.wrench, 10_000];
  return `${Buffer.from(JSON.stringify(approved)).toString("base64url")}.${signature}`;
};

describe("prices approved before charging", () => {
  it("RF-PR-13: the check approves the prices only when none changed", async () => {
    const app = await seededApp();
    expect(await approvalOf(app, [line(ids.wrench)])).toMatch(/^[\w-]+\.[\w-]+$/);
    await raiseWrench(app);
    expect(await approvalOf(app, [line(ids.wrench)])).toBeNull();
  });

  it("ADR-0027 §3: a price changed after the approval is charged as approved, with an anomaly", async () => {
    const app = await seededApp();
    const lines = [line(ids.wrench), line(ids.cable)];
    const approval = (await approvalOf(app, lines)) as string;
    await raiseWrench(app);
    const response = await charge(app, sale(lines, { approval }));
    expect(response.status).toBe(200);
    // 17 097,48 + 1 615,35 = 18 712,83 → 19 000, as shown.
    expect(await sales(app)).toEqual([{ total_cents: 1_900_000 }]);
    const [wrench] = await app.db
      .selectFrom("sale_line")
      .select("unit_price_e4")
      .orderBy("position")
      .execute();
    expect(wrench).toEqual({ unit_price_e4: 170_974_815 });
    expect(await anomalies(app)).toEqual([
      {
        type: "priceChangedAtCharge",
        data: JSON.stringify({ productId: ids.wrench, chargedPrice: 17_097.4815, newPrice: 18_122.775 }),
      },
    ]);
    // RF-AN-01: as Anomalías shows it.
    const shown = (await shownAnomalies(app)).find(({ kind }) => kind === "price");
    expect(shown?.detail).toMatchObject({
      expected: ["Se cobró", "$ 17.097"],
      found: ["Precio nuevo", "$ 18.123"],
    });
  });

  it("ADR-0028 §6: «Reintentar» with the same Idempotency-Key gets the same answer, charged once", async () => {
    const app = await seededApp();
    const lines = [line(ids.wrench)];
    const approval = (await approvalOf(app, lines)) as string;
    await raiseWrench(app);
    const key = { "Idempotency-Key": "charge-approved" };
    const first = await (await charge(app, sale(lines, { approval }), key)).json();
    expect(await (await charge(app, sale(lines, { approval }), key)).json()).toEqual(first);
    expect(await sales(app)).toHaveLength(1);
  });

  it("RF-PR-13: an approval with a price changed by hand is refused", async () => {
    const app = await seededApp();
    const lines = [line(ids.wrench)];
    const approval = tampered((await approvalOf(app, lines)) as string);
    await raiseWrench(app);
    const response = await charge(app, sale([line(ids.wrench, { unitPrice: 1 })], { approval }));
    expect(response.status).toBe(409);
    expect(await sales(app)).toEqual([]);
  });

  it("RF-PR-13: an approval older than 10 minutes is refused", async () => {
    const app = await seededApp();
    const lines = [line(ids.wrench)];
    const approval = (await approvalOf(app, lines)) as string;
    await raiseWrench(app);
    app.setNow("2026-12-16T15:10:00.001Z");
    expect((await charge(app, sale(lines, { approval }))).status).toBe(409);
  });

  it("S11, RF-PR-13: one of when the server's clock was ahead does not last longer once it is back", async () => {
    const app = await seededApp();
    const lines = [line(ids.wrench)];
    app.setNow("2026-12-16T18:00:00.000Z");
    const approval = (await approvalOf(app, lines)) as string;
    await raiseWrench(app);
    app.setNow("2026-12-16T15:00:00.000Z");
    expect((await charge(app, sale(lines, { approval }))).status).toBe(409);
  });

  it("RF-PR-13: a line the approval does not have is refused", async () => {
    const app = await seededApp();
    const approval = (await approvalOf(app, [line(ids.wrench)])) as string;
    await raiseWrench(app);
    const response = await charge(app, sale([line(ids.wrench), line(ids.cable)], { approval }));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "price_changed" });
  });

  it("RF-PR-13: something that is not an approval is refused", async () => {
    const app = await seededApp();
    await raiseWrench(app);
    expect((await charge(app, sale([line(ids.wrench)], { approval: "nothing" }))).status).toBe(409);
  });
});
