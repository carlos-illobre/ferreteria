// What a receiving leaves in Anomalías, read back as the screen shows it and resolved from there (CU-13, CU-03,
// RF-AN-01, RF-AN-02, RF-AN-03, RF-CO-07, RF-CO-08, RF-CO-09, RF-LP-06).
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { shownAnomalies as shown } from "@backend/app/shownAnomalies";
import type { Anomaly } from "@shared/anomalies/types";
import { confirmed, receiveApp, receiveIds, type ReceiveApp } from "./receiveFixtures";

const titled = async (app: ReceiveApp, title: string): Promise<Anomaly | undefined> =>
  (await shown(app)).find((anomaly) => anomaly.title === title);
const resolve = (app: ReceiveApp, id: string): Promise<Response> =>
  app.request("/api/anomalies/resolve", postJson({ id, way: "main", comment: "" }));

const INVOICE = "La factura de Proveedor de prueba trae otro precio";

// The invented note, and a line that only shares «cinta» with the listed tape.
const received = async (app: ReceiveApp, isCorrected = false) => {
  const { readingId, document } = await app.readNote();
  const body = { ...confirmed(document), reading: { readingId, isCorrected } };
  body.lines.push({
    productId: null,
    readText: "Cinta roja 10 m",
    provisionalName: null,
    quantity: 1,
    price: 0,
  });
  await app.save(body);
};

const keptCost = async ({ db }: ReceiveApp): Promise<number | undefined> =>
  (
    await db.selectFrom("invoice_cost").select("cost_e4").where("product_id", "=", receiveIds.tape).execute()
  )[0]?.cost_e4;

// RF-LP-06: the tape's list includes 21 % VAT: its list price and the order's are $ 1.452 with VAT.
const withVatList = async ({ db }: ReceiveApp): Promise<void> => {
  await db
    .updateTable("product")
    .set({ is_list_with_vat: 1, list_price_e4: 14_641_000 })
    .where("id", "=", receiveIds.tape)
    .execute();
  await db
    .updateTable("purchase_order_line")
    .set({ list_price_e4: 14_641_000 })
    .where("product_id", "=", receiveIds.tape)
    .execute();
};

describe("a receiving's anomalies in Anomalías", () => {
  it("RF-CO-09 RF-AN-02: the invoice's price shows next to the order's and «Usar el precio de la factura» keeps it", async () => {
    const app = await receiveApp();
    await received(app);
    const invoice = await titled(app, INVOICE);
    expect(invoice).toMatchObject({
      kind: "price",
      what: "Cinta aisladora 20 m negra",
      detail: {
        type: "compare",
        expected: ["En el pedido P-0038", "$ 1.089"],
        found: ["En la factura A 0001-00005678", "$ 1.200"],
        note: expect.stringMatching(/^Sube 10 % sobre lo pedido/),
      },
      fix: "Usar el precio de la factura",
    });
    expect((await resolve(app, invoice?.id ?? "")).status).toBe(200);
    expect(await keptCost(app)).toBe(12_000_000);
  });

  it("RF-LP-06 RF-CO-09: with a list with VAT, both prices compare without VAT and the cost is kept with it", async () => {
    const app = await receiveApp();
    await withVatList(app);
    await received(app);
    const invoice = await titled(app, INVOICE);
    expect(invoice?.detail).toMatchObject({ expected: ["En el pedido P-0038", "$ 1.089"] });
    await resolve(app, invoice?.id ?? "");
    expect(await keptCost(app)).toBe(14_520_000);
  });

  it("RF-LP-06: the same price as the order's, without VAT, is no anomaly", async () => {
    const app = await receiveApp();
    await withVatList(app);
    const { document } = await app.readNote();
    const body = confirmed(document);
    body.lines = body.lines.map((line) =>
      line.productId === receiveIds.tape ? { ...line, price: 1089 } : line,
    );
    await app.save(body);
    expect(await titled(app, INVOICE)).toBeUndefined();
  });

  it("RF-CO-08 RF-AN-02: a provisional product suggests the listed one most like it, and links to it in one tap", async () => {
    const app = await receiveApp();
    await received(app);
    const provisional = (await shown(app)).find(({ what }) => what === "Cinta roja 10 m");
    expect(provisional).toMatchObject({
      kind: "provisional",
      detail: {
        type: "match",
        name: "Cinta aisladora 20 m negra",
        detail: "Proveedor de prueba · 1002 · parecido al 33 %",
      },
      fix: "Vincular con el sugerido",
      alt: "Elegir otro",
    });
    expect((await resolve(app, provisional?.id ?? "")).status).toBe(200);
    const linked = await app.db
      .selectFrom("product")
      .select("linked_product_id")
      .where("name", "=", "Cinta roja 10 m")
      .execute();
    expect(linked).toEqual([{ linked_product_id: receiveIds.tape }]);
  });

  it("RF-CO-08: one like no listed product suggests none", async () => {
    const app = await receiveApp();
    await received(app);
    expect((await shown(app)).find(({ what }) => what === "Llave térmica 2x16 A")).toMatchObject({
      detail: null,
      fix: "Marcar revisada",
      alt: "Ver el producto",
    });
  });

  it("RF-CO-07: one product in two lines is one arrival: together they are what was ordered", async () => {
    const app = await receiveApp();
    const body = confirmed((await app.readNote()).document);
    const tape = body.lines.find(({ productId }) => productId === receiveIds.tape);
    if (!tape) throw new Error("The tape is in the note");
    body.lines = [
      { ...tape, quantity: 6 },
      { ...tape, quantity: 4 },
    ];
    await app.save(body);
    const found = await app.db
      .selectFrom("anomaly")
      .select("subject")
      .where("type", "=", "receivingDifference")
      .execute();
    expect(found.map(({ subject }) => subject)).not.toContain("Cinta aisladora 20 m negra");
  });

  it("RF-CO-07 RF-AN-03: a difference with the order and a corrected reading show to be reviewed", async () => {
    const app = await receiveApp();
    await received(app, true);
    expect(await titled(app, "Llegó distinto de lo pedido")).toMatchObject({
      what: "Tornillo autoperforante 8x1 (x100)",
      fix: "Marcar revisada",
      alt: "Ver la recepción",
    });
    expect(await titled(app, "Se corrigió lo leído de una foto")).toMatchObject({ what: "R 0001-00001234" });
  });
});
