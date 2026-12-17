// What a receiving refuses, saving it twice and the devices told (CU-13, RF-CO-07, RF-CO-08; ADR-0022 §5, ADR-0028 §6,
// ADR-0029 §3).
import { describe, expect, it } from "vitest";
import { commonIds } from "@backend/db/seed/commonIds";
import { eventText as event, openChannel } from "@backend/app/eventsFixtures";
import { confirmed, receiveApp, receiveIds, type ReceiveApp } from "./receiveFixtures";

const noteOf = async (app: ReceiveApp) => confirmed((await app.readNote()).document);

const line = { productId: null, readText: "Pinza", provisionalName: null, quantity: 1, price: 100 };

describe("POST /api/receive/save refuses", () => {
  it.each([
    ["RF-CO-02: a supplier not in the list (400)", { supplier: "Otro" }, 400],
    [
      "RF-CO-07: a product of another supplier (404)",
      { lines: [{ ...line, productId: commonIds.products.wrench }] },
      404,
    ],
    ["CU-13: no line (400)", { lines: [] }, 400],
    [
      "RF-CO-08: only a provisional line with nothing arrived (400)",
      { lines: [{ ...line, quantity: 0 }] },
      400,
    ],
    [
      "RF-CO-08: a provisional line without what was read (400)",
      { lines: [{ ...line, readText: " " }] },
      400,
    ],
    ["CU-13: a negative quantity (400)", { lines: [{ ...line, quantity: -1 }] }, 400],
    [
      "RF-CO-04: an invoice without a total (400)",
      { invoice: { number: "A 1", total: 0, dueDate: "2027-01-01" } },
      400,
    ],
  ])("%s", async (_, change, status) => {
    const app = await receiveApp();
    const response = await app.save({ ...(await noteOf(app)), ...change });
    expect(response.status).toBe(status);
    expect(await app.db.selectFrom("receiving").select("id").execute()).toEqual([]);
  });
});

describe("POST /api/receive/save", () => {
  it("RF-CO-08: a provisional line with nothing arrived is dropped; one named by what was read keeps it", async () => {
    const app = await receiveApp();
    const body = await noteOf(app);
    body.lines = [{ ...line, quantity: 0, readText: "Nada" }, line, ...body.lines.slice(0, 1)];
    await app.save(body);
    const names = await app.db
      .selectFrom("product")
      .select("name")
      .where("status", "=", "provisional")
      .execute();
    expect(names).toEqual([{ name: "Pinza" }]);
  });

  it("ADR-0028 §6: saved twice with the same Idempotency-Key, the stock is added once", async () => {
    const app = await receiveApp();
    const body = await noteOf(app);
    const [first, again] = [await app.save(body, "same-key"), await app.save(body, "same-key")];
    expect(await again.json()).toEqual(await first.json());
    const { stock_milli } = await app.db
      .selectFrom("product")
      .select("stock_milli")
      .where("id", "=", receiveIds.screws)
      .executeTakeFirstOrThrow();
    expect(stock_milli).toBe(2000);
  });

  it("ADR-0029 §3: every device hears of the catalog's new version, which the products received carry", async () => {
    const app = await receiveApp();
    const body = await noteOf(app);
    const channel = await openChannel(app);
    await channel.next();
    await app.save(body);
    const { value } = await app.db
      .selectFrom("counter")
      .select("value")
      .where("name", "=", "catalog")
      .executeTakeFirstOrThrow();
    expect(await channel.next()).toBe(event("catalogChanged", { version: value }));
    const versions = await app.db
      .selectFrom("product")
      .select("catalog_version")
      .where("supplier_id", "=", receiveIds.supplier)
      .execute();
    expect(versions).toEqual([
      { catalog_version: value },
      { catalog_version: value },
      { catalog_version: value },
    ]);
    await channel.close();
  });
});
