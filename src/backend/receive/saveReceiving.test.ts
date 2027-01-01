// Confirming a delivery note against the real server (CU-13 step 4, CU-08, RF-CO-04, RF-CO-06 to RF-CO-09,
// RF-IN-09, RF-GE-07; ADR-0022 §5, ADR-0029 §3).
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { InvoicesData } from "@shared/invoices/types";
import { confirmed, receiveApp, receiveIds, type ReceiveApp } from "./receiveFixtures";

const stock = async ({ db }: ReceiveApp, id: string): Promise<number> =>
  (await db.selectFrom("product").select("stock_milli").where("id", "=", id).executeTakeFirstOrThrow())
    .stock_milli;
const anomalies = ({ db }: ReceiveApp) =>
  db.selectFrom("anomaly").select(["type", "subject", "data", "closed_at"]).orderBy("type").execute();
const orderOf = ({ db }: ReceiveApp) =>
  db
    .selectFrom("purchase_order")
    .select(["status", "received_day"])
    .where("id", "=", receiveIds.order)
    .executeTakeFirstOrThrow();

const lateOrder = (app: ReceiveApp): Promise<void> =>
  openAnomaly(app.db, {
    ...{ type: "lateOrder", key: receiveIds.order, subject: "P-0038" },
    data: { supplier: "Proveedor de prueba", expectedOn: "2026-12-11" },
    ...{ originId: receiveIds.order, userId: null, now: new Date("2026-12-16T09:00:00.000Z") },
  });

describe("POST /api/receive/save", () => {
  it("CU-13 RF-IN-09 RF-CO-06: the stock is added (a box adds its units) and a line short leaves the order partial", async () => {
    const app = await receiveApp();
    const { readingId, document } = await app.readNote();
    const response = await app.save(confirmed(document, readingId));
    expect(await response.json()).toEqual({ receivingId: expect.any(String), orderStatus: "partial" });
    expect([await stock(app, receiveIds.screws), await stock(app, receiveIds.tape)]).toEqual([2000, 100_000]);
    expect(await orderOf(app)).toEqual({ status: "partial", received_day: "2026-12-16" });
    const lines = await app.db
      .selectFrom("purchase_order_line")
      .select("received_milli")
      .orderBy("position")
      .execute();
    expect(lines).toEqual([{ received_milli: 2000 }, { received_milli: 10_000 }]);
    const movements = await app.db
      .selectFrom("stock_movement")
      .select(["kind", "quantity_milli"])
      .where("kind", "=", "receiving")
      .execute();
    expect(movements).toHaveLength(3);
  });

  it("RF-CO-08: a line in no list becomes a provisional product of the supplier, with the stock that came", async () => {
    const app = await receiveApp();
    await app.save(confirmed((await app.readNote()).document));
    const provisional = await app.db
      .selectFrom("product")
      .select(["name", "status", "list_price_e4", "stock_milli", "supplier_id", "search_text"])
      .where("status", "=", "provisional")
      .execute();
    expect(provisional).toEqual([
      {
        ...{ name: "Llave térmica 2x16 A", status: "provisional", list_price_e4: null, stock_milli: 1000 },
        ...{ supplier_id: receiveIds.supplier, search_text: "llave termica 2x16 a" },
      },
    ]);
  });

  it("RF-PR-16: its note does not say its VAT rate: it takes the one of Administración, and follows it", async () => {
    const app = await receiveApp();
    await app.request("/api/admin/params", postJson({ values: { vat: 10.5 } }));
    await app.save(confirmed((await app.readNote()).document));
    const rate = () =>
      app.db.selectFrom("product").select("vat_rate_e2").where("status", "=", "provisional").execute();
    expect(await rate()).toEqual([{ vat_rate_e2: 1050 }]);
    await app.request("/api/admin/params", postJson({ values: { vat: 21 } }));
    expect(await rate()).toEqual([{ vat_rate_e2: 2100 }]);
  });

  it("CU-13 RF-CO-07 RF-CO-08 RF-CO-09: the anomalies it leaves, and the late order's closes", async () => {
    const app = await receiveApp();
    await lateOrder(app);
    await app.save(confirmed((await app.readNote()).document));
    const found = await anomalies(app);
    expect(found.map(({ type, subject, closed_at }) => [type, subject, closed_at !== null])).toEqual([
      ["invoicePrice", "Cinta aisladora 20 m negra", false],
      ["lateOrder", "P-0038", true],
      ["provisionalProduct", "Llave térmica 2x16 A", false],
      ["receivingDifference", "Tornillo autoperforante 8x1 (x100)", false],
    ]);
    expect(JSON.parse(found[3]?.data ?? "")).toEqual({
      orderCode: "P-0038",
      productId: receiveIds.screws,
      ordered: 3,
      received: 2,
    });
    expect(JSON.parse(found[0]?.data ?? "")).toEqual({
      ...{
        productId: receiveIds.tape,
        supplier: "Proveedor de prueba",
        orderCode: "P-0038",
        orderPrice: 1080,
      },
      ...{ invoiceNumber: "A 0001-00005678", invoicePrice: 1200 },
    });
  });

  it("RF-CO-06: everything that was awaited arrived: the order is received", async () => {
    const app = await receiveApp();
    const body = confirmed((await app.readNote()).document);
    body.lines = body.lines.map((line) =>
      line.productId === receiveIds.screws ? { ...line, quantity: 3 } : line,
    );
    expect((await (await app.save(body)).json()) as unknown).toMatchObject({ orderStatus: "received" });
    expect((await orderOf(app)).status).toBe("received");
  });

  it("RF-CO-04 RF-GE-07: the invoice goes to Facturas with its delivery note; the photo is deleted", async () => {
    const app = await receiveApp();
    const { readingId, document } = await app.readNote();
    await app.save({ ...confirmed(document), reading: { readingId, isCorrected: true } });
    const { invoices } = (await (await app.request("/api/invoices/invoices")).json()) as InvoicesData;
    expect(invoices).toEqual([
      {
        ...{
          id: expect.any(String),
          supplier: "Proveedor de prueba",
          number: "A 0001-00005678",
          total: 33015,
        },
        ...{
          dueDate: "2027-01-15",
          paidDate: null,
          deliveryNote: "R 0001-00001234",
          receivedDate: "2026-12-16",
        },
      },
    ]);
    expect(app.files()).toEqual([]);
    expect((await anomalies(app)).map(({ type }) => type)).toContain("readingCorrected");
  });
});
