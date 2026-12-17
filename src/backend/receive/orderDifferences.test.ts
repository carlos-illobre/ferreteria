// What arrived against what the order awaited (CU-13, RF-CO-07, RF-CO-09, RF-AN-03).
import { describe, expect, it } from "vitest";
import { confirmed, receiveApp, receiveIds, type ReceiveApp } from "./receiveFixtures";

const anomalies = ({ db }: ReceiveApp) =>
  db.selectFrom("anomaly").select(["type", "subject", "data"]).orderBy("type").execute();

const differences = async (app: ReceiveApp): Promise<[number, number][]> =>
  (await anomalies(app))
    .filter(({ type }) => type === "receivingDifference")
    .map(({ data }) => JSON.parse(data ?? "") as { ordered: number; received: number })
    .map(({ ordered, received }): [number, number] => [ordered, received])
    .sort(([one], [other]) => one - other);

describe("a receiving against its order", () => {
  it("RF-AN-03: a price off the order by less than the threshold of Administración is no anomaly", async () => {
    const app = await receiveApp();
    await app.request("/api/admin/params", {
      method: "POST",
      body: JSON.stringify({ values: { priceDiff: 12 } }),
      headers: { "Content-Type": "application/json" },
    });
    await app.save(confirmed((await app.readNote()).document));
    expect((await anomalies(app)).map(({ type }) => type)).toEqual([
      "provisionalProduct",
      "receivingDifference",
    ]);
  });

  it("RF-CO-07: an ordered product that did not come and one not ordered are differences", async () => {
    const app = await receiveApp();
    const body = { ...confirmed((await app.readNote()).document), invoice: null };
    body.lines = [
      { productId: receiveIds.tape, readText: "", provisionalName: null, quantity: 12, price: 1080 },
    ];
    await app.save(body);
    const found = (await anomalies(app)).map(
      ({ data }) => JSON.parse(data ?? "") as { ordered: number; received: number },
    );
    expect(found.map(({ ordered, received }) => [ordered, received])).toEqual([
      [10, 12],
      [3, 0],
    ]);
  });

  it("RF-CO-07: without an open order it is received all the same, with no differences", async () => {
    const app = await receiveApp();
    const body = confirmed((await app.readNote()).document);
    await app.db.updateTable("purchase_order").set({ status: "cancelled" }).execute();
    expect((await (await app.save(body)).json()) as unknown).toMatchObject({ orderStatus: null });
    expect((await anomalies(app)).map(({ type }) => type)).toEqual(["provisionalProduct"]);
    const receiving = await app.db
      .selectFrom("receiving")
      .select(["order_id", "number", "note_day"])
      .execute();
    expect(receiving).toEqual([{ order_id: null, number: "R 0001-00001234", note_day: "2026-12-16" }]);
  });

  it("RF-CO-07: a listed product not ordered and one ordered that came with nothing are differences", async () => {
    const app = await receiveApp();
    await app.db.deleteFrom("purchase_order_line").where("product_id", "=", receiveIds.tape).execute();
    const body = confirmed((await app.readNote()).document);
    body.lines = body.lines.map((line) => ({
      ...line,
      quantity: line.productId === receiveIds.screws ? 0 : line.quantity,
    }));
    await app.save(body);
    expect(await differences(app)).toEqual([
      [0, 10],
      [3, 0],
    ]);
  });

  it("CU-13: a reading corrected without a note number is named by its supplier", async () => {
    const app = await receiveApp();
    const { readingId, document } = await app.readNote();
    await app.save({ ...confirmed(document), number: "", reading: { readingId, isCorrected: true } });
    const corrected = (await anomalies(app)).find(({ type }) => type === "readingCorrected");
    expect(corrected?.subject).toBe("Proveedor de prueba");
  });
});
