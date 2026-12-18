// Saving the paper sales of a day against the real server (CU-10, RF-VE-05, RF-VE-04, RF-VE-06; CU-08, RF-GE-07,
// ADR-0022 §5, ADR-0039 §2).
import { describe, expect, it } from "vitest";
import type { PaperSales } from "@shared/sales/types";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { addCustomers, customerIds, ids, testSales } from "./salesFixtures";

const paper = (change: Partial<PaperSales> = {}): PaperSales => ({
  day: "2026-12-15",
  sales: [
    {
      lines: [
        { productId: ids.silicone, quantity: 2, price: 3500 },
        { productId: ids.cable, quantity: 2.5, price: 1000.5 },
      ],
      ...{ paymentMethod: "cash", invoiceType: "B", customerId: null },
    },
    {
      lines: [{ productId: ids.tape, quantity: 1, price: 2000 }],
      ...{ paymentMethod: "account", invoiceType: "B", customerId: customerIds.account },
    },
  ],
  reading: null,
  ...change,
});

const codeOf = async (response: Response): Promise<[number, string]> => [
  response.status,
  ((await response.json()) as { code: string }).code,
];

describe("saving paper sales (POST /api/sales/paper)", () => {
  it("RF-VE-05 CU-16: with their real day and no time, at the price noted, the stock taken and each one in Anomalías", async () => {
    const app = await testSales();
    await addCustomers(app);
    const response = await app.post("paper", paper());
    const { saleIds } = (await response.json()) as { saleIds: string[] };
    expect(saleIds).toHaveLength(2);
    const sales = await app.db.selectFrom("sale").selectAll().orderBy("total_cents", "desc").execute();
    expect(
      sales.map((sale) => [sale.day, sale.sold_at, sale.is_paper, sale.total_cents, sale.surcharge_e2]),
    ).toEqual([
      ["2026-12-15", null, 1, 950_125, 0],
      ["2026-12-15", null, 1, 200_000, 0],
    ]);
    const lines = await app.db
      .selectFrom("sale_line")
      .selectAll()
      .where("product_id", "=", ids.cable)
      .execute();
    expect(lines[0]).toMatchObject({
      ...{ product_id: ids.cable, quantity_milli: 2500, unit_price_e4: 10_005_000, unit_cost_e4: 10_769_000 },
      ...{ markup_e2: null, is_manual_price: 1 },
    });
    expect([await app.stock(ids.silicone), await app.stock(ids.cable)]).toEqual([10, 83]);
    expect((await app.anomalies()).map(({ type, subject }) => [type, subject]).sort()).toEqual([
      ["paperSale", "$ 2.000"],
      ["paperSale", "$ 9.501"],
    ]);
    // RF-AN-01: as Anomalías shows them.
    expect((await shownAnomalies(app)).map(({ title }) => title)).toEqual([
      "Venta cargada desde el papel",
      "Venta cargada desde el papel",
    ]);
    expect((await app.day("2026-12-15")).sales.map(({ time }) => time)).toEqual([null, null]);
  });

  it("RF-GE-07: read from the photo, the reading ends and its photo is deleted", async () => {
    const app = await testSales();
    await addCustomers(app);
    const { readingId } = (await (await app.readPhoto()).json()) as { readingId: string };
    await app.post("paper", paper({ reading: { readingId, isCorrected: true } }));
    expect(await app.db.selectFrom("ai_reading").select(["file_hash", "is_corrected"]).execute()).toEqual([
      { file_hash: null, is_corrected: 1 },
    ]);
  });

  it("ADR-0039 §2: a provisional product without a list price costs nothing", async () => {
    const app = await testSales();
    await app.db
      .updateTable("product")
      .set({ list_price_e4: null, status: "provisional" })
      .where("id", "=", ids.tape)
      .execute();
    await app.post(
      "paper",
      paper({
        sales: [{ ...(paper().sales[1] as PaperSales["sales"][0]), paymentMethod: "cash", customerId: null }],
      }),
    );
    expect(await app.db.selectFrom("sale_line").select("unit_cost_e4").execute()).toEqual([
      { unit_cost_e4: 0 },
    ]);
  });

  it.each([
    ["RF-VE-05: a day older than the days back", "2026-12-08"],
    ["RF-VE-05: a day still to come", "2026-12-17"],
  ])("%s answers 400", async (_, day) => {
    const app = await testSales();
    await addCustomers(app);
    expect(await codeOf(await app.post("paper", paper({ day })))).toEqual([400, "paper_day_out_of_reach"]);
    expect(await app.db.selectFrom("sale").selectAll().execute()).toEqual([]);
  });

  it.each([
    ["RF-VE-04: on account, a customer who cannot take it", customerIds.plain, [409, "account_not_allowed"]],
    ["RF-CC-06: on account, a blocked customer", customerIds.blocked, [409, "account_not_allowed"]],
    ["RF-VE-04: a customer that does not exist", "nope", [404, "customer_not_found"]],
  ] as const)("%s answers %j", async (_, customerId, expected) => {
    const app = await testSales();
    await addCustomers(app);
    const [cash, onAccount] = paper().sales as [PaperSales["sales"][0], PaperSales["sales"][0]];
    expect(
      await codeOf(await app.post("paper", paper({ sales: [cash, { ...onAccount, customerId }] }))),
    ).toEqual(expected);
  });

  it.each([
    ["RF-VE-06: a product that does not exist", "nope", [404, "product_not_found"]],
    ["RF-VE-06: a product not for sale", ids.tape, [409, "not_for_sale"]],
  ] as const)("%s answers %j", async (_, productId, expected) => {
    const app = await testSales();
    await app.db.updateTable("product").set({ status: "notForSale" }).where("id", "=", ids.tape).execute();
    const line = { productId, quantity: 1, price: 10 };
    const sale = {
      lines: [line],
      paymentMethod: "cash" as const,
      invoiceType: "B" as const,
      customerId: null,
    };
    expect(await codeOf(await app.post("paper", paper({ sales: [sale] })))).toEqual(expected);
  });

  it.each([
    ["without sales", { sales: [] }],
    [
      "a line without price",
      {
        sales: [
          {
            lines: [{ productId: ids.tape, quantity: 1, price: 0 }],
            paymentMethod: "cash",
            invoiceType: "B",
            customerId: null,
          },
        ],
      },
    ],
    ["a day that is not one", { day: "15/12" }],
  ])("RF-VE-05: %s, 400", async (_, change) => {
    expect((await (await testSales()).post("paper", { ...paper(), ...change })).status).toBe(400);
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, saved once", async () => {
    const app = await testSales();
    await addCustomers(app);
    const key = { "Idempotency-Key": "paper-1" };
    await app.post("paper", paper(), key);
    await app.post("paper", paper(), key);
    expect(await app.db.selectFrom("sale").selectAll().execute()).toHaveLength(2);
  });
});
