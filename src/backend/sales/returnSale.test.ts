// Returning products of a sale against the real server (CU-10, RF-VE-08, RF-VE-07; CU-08, ADR-0022 §5).
import { describe, expect, it } from "vitest";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { addSale, ids, testSales, type SalesApp } from "./salesFixtures";

// 2 silicones at 4 000 and 10 m of cable at 1 200: 20 000 of goods, charged 20 100 (with its surcharge).
const withSale = async (): Promise<SalesApp> => {
  const app = await testSales();
  await addSale(app, {
    id: "s1",
    total: 20_100,
    lines: [
      [ids.silicone, 2, 4000],
      [ids.cable, 10, 1200],
    ],
  });
  return app;
};

const back = (lines: [string, number][], reason = "Vino fallado") => ({
  saleId: "s1",
  reason,
  lines: lines.map(([lineId, quantity]) => ({ lineId, quantity })),
});

const codeOf = async (response: Response): Promise<[number, string]> => [
  response.status,
  ((await response.json()) as { code: string }).code,
];

describe("returning products (POST /api/sales/return)", () => {
  it("RF-VE-08: they go back to the stock; the sale keeps what the customer still has and what was given back", async () => {
    const app = await withSale();
    const response = await app.post("return", back([["s1-1", 2.5]]));
    expect(response.status).toBe(200);
    // 2,5 × 1 200 = 3 000 of 20 000 of goods: 15 % of the 20 100 charged.
    expect(await response.json()).toMatchObject({
      id: "s1",
      returned: 3015,
      summary: "Silicona acética Fixnova A300 280 ml transparente · 2 un. · y 1 más",
      items: [{ quantity: 2 }, { lineId: "s1-1", quantity: 7.5, unit: "m" }],
    });
    expect(await app.stock(ids.cable)).toBe(88);
    expect(await app.anomalies()).toEqual([
      {
        type: "saleVoided",
        subject: "$ 3.015",
        data: JSON.stringify({ saleId: "s1", kind: "return", reason: "Vino fallado" }),
        closed_at: null,
      },
    ]);
    // RF-AN-01: as Anomalías shows it.
    expect((await shownAnomalies(app))[0]).toMatchObject({ what: "$ 3.015 · Vino fallado" });
  });

  it("RF-VE-08: everything returned gives back the whole total, return after return", async () => {
    const app = await withSale();
    await app.post("return", back([["s1-0", 1]]));
    await app.post(
      "return",
      back([
        ["s1-0", 1],
        ["s1-1", 10],
      ]),
    );
    expect((await app.day("2026-12-16")).sales[0]?.returned).toBe(20_100);
    expect([await app.stock(ids.silicone), await app.stock(ids.cable)]).toEqual([14, 95.5]);
  });

  it.each([
    ["more than the customer still has", [["s1-0", 3]]],
    ["a line of another sale", [["other", 1]]],
  ] as [string, [string, number][]][])("RF-VE-08: %s answers 409", async (_, lines) => {
    const app = await withSale();
    expect(await codeOf(await app.post("return", back(lines)))).toEqual([409, "return_exceeds"]);
    expect(await app.stock(ids.silicone)).toBe(12);
  });

  it("RF-VE-08: a voided sale has nothing to return; one that does not exist, 404", async () => {
    const app = await withSale();
    await app.post("void", { saleId: "s1", reason: "x" });
    expect(await codeOf(await app.post("return", back([["s1-0", 1]])))).toEqual([409, "sale_voided"]);
    const missing = { ...back([["s1-0", 1]]), saleId: "nope" };
    expect(await codeOf(await app.post("return", missing))).toEqual([404, "sale_not_found"]);
  });

  it.each([
    ["without a reason", back([["s1-0", 1]], "")],
    ["without products", back([])],
    ["a quantity of zero", back([["s1-0", 0]])],
    [
      "the same line twice",
      back([
        ["s1-0", 1],
        ["s1-0", 1],
      ]),
    ],
  ])("RF-VE-08: %s, 400", async (_, body) => {
    expect((await (await withSale()).post("return", body)).status).toBe(400);
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, returned once", async () => {
    const app = await withSale();
    const key = { "Idempotency-Key": "return-1" };
    await app.post("return", back([["s1-0", 1]]), key);
    await app.post("return", back([["s1-0", 1]]), key);
    expect(await app.stock(ids.silicone)).toBe(13);
  });
});
