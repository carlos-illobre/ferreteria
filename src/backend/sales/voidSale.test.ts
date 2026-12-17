// Voiding a sale against the real server (CU-10, RF-VE-08; CU-08, ADR-0022 §5, ADR-0029 §3).
import { describe, expect, it } from "vitest";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { addSale, ids, testSales, type SalesApp } from "./salesFixtures";

// Silicone: 12 counted; cable: 85,5 m counted.
const withSale = async (): Promise<SalesApp> => {
  const app = await testSales();
  await addSale(app, {
    id: "s1",
    total: 20_000,
    lines: [
      [ids.silicone, 2, 4000],
      [ids.cable, 10, 1200],
    ],
  });
  return app;
};

describe("voiding a sale (POST /api/sales/void)", () => {
  it("RF-VE-08: voided with when and why; everything sold goes back to the stock and to Anomalías", async () => {
    const app = await withSale();
    const response = await app.post("void", { saleId: "s1", reason: "se cobró dos veces" });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      id: "s1",
      voidNote: "Anulada a las 12:00. Motivo: «se cobró dos veces».",
    });
    expect([await app.stock(ids.silicone), await app.stock(ids.cable)]).toEqual([14, 95.5]);
    expect(await app.anomalies()).toEqual([
      {
        type: "saleVoided",
        subject: "$ 20.000",
        data: JSON.stringify({ saleId: "s1", kind: "void", reason: "se cobró dos veces" }),
        closed_at: null,
      },
    ]);
    // RF-AN-01: as Anomalías shows it.
    expect((await shownAnomalies(app))[0]).toMatchObject({
      title: "Venta anulada o devuelta",
      what: "$ 20.000 · se cobró dos veces",
    });
  });

  it("RF-VE-08: what was already returned does not come back twice", async () => {
    const app = await withSale();
    await app.post("return", {
      saleId: "s1",
      reason: "Vino fallado",
      lines: [{ lineId: "s1-0", quantity: 2 }],
    });
    await app.post("void", { saleId: "s1", reason: "Se cobró mal" });
    expect([await app.stock(ids.silicone), await app.stock(ids.cable)]).toEqual([14, 95.5]);
  });

  it("ADR-0029 §3: the products' rows change, so the devices catch up", async () => {
    const app = await withSale();
    const version = async (): Promise<number> =>
      (
        await app.db
          .selectFrom("counter")
          .select("value")
          .where("name", "=", "catalog")
          .executeTakeFirstOrThrow()
      ).value;
    const before = await version();
    await app.post("void", { saleId: "s1", reason: "x" });
    expect(await version()).toBe(before + 2);
  });

  it.each([
    ["RF-VE-08: a sale already voided", "s1", [409, "sale_voided"]],
    ["RF-VE-08: a sale that does not exist", "nope", [404, "sale_not_found"]],
  ])("%s answers %j", async (_, saleId, [status, code]) => {
    const app = await withSale();
    await app.post("void", { saleId: "s1", reason: "x" });
    const response = await app.post("void", { saleId, reason: "y" });
    expect([response.status, ((await response.json()) as { code: string }).code]).toEqual([status, code]);
    expect(await app.stock(ids.silicone)).toBe(14);
  });

  it.each([
    ["without a reason", { saleId: "s1", reason: "  " }],
    ["without the sale", { reason: "x" }],
  ])("RF-VE-08: %s, 400", async (_, body) => {
    expect((await (await withSale()).post("void", body)).status).toBe(400);
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, voided once", async () => {
    const app = await withSale();
    const key = { "Idempotency-Key": "void-1" };
    const first = await app.post("void", { saleId: "s1", reason: "x" }, key);
    const again = await app.post("void", { saleId: "s1", reason: "x" }, key);
    expect([first.status, again.status]).toEqual([200, 200]);
    expect(await app.stock(ids.silicone)).toBe(14);
  });
});
