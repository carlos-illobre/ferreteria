// RF-GE-10, ADR-0034 §1: a notebook page typed by hand from its photo while no AI is chosen is kept as an example
// with what was saved, as its reading should have said it.
import { afterEach, describe, expect, it, vi } from "vitest";
import { noProviderChosen } from "@backend/reading/exampleFixtures";
import { keptAnswer } from "@backend/reading/keptAnswer";
import { addCustomers, customerIds, ids, testSales } from "./salesFixtures";

afterEach(() => {
  vi.stubEnv("AI_READER", "invented");
});

describe("a notebook page typed from its photo", () => {
  it("RF-GE-10: the page is not read, and its sales are kept with their products, prices, methods and customers", async () => {
    noProviderChosen();
    const app = await testSales();
    await addCustomers(app);
    const read = (await (await app.readPhoto()).json()) as { readingId: string; document: unknown };
    expect(read.document).toBeNull();
    const saved = await app.post("paper", {
      day: "2026-12-15",
      sales: [
        {
          lines: [{ productId: ids.silicone, quantity: 2, price: 3500 }],
          paymentMethod: "cash",
          invoiceType: "B",
          customerId: null,
        },
        {
          lines: [{ productId: ids.tape, quantity: 1, price: 2000 }],
          paymentMethod: "account",
          invoiceType: "B",
          customerId: customerIds.account,
        },
      ],
      reading: { readingId: read.readingId, isCorrected: false },
    });
    expect(saved.status).toBe(200);
    const names = await app.db
      .selectFrom("product")
      .select(["id", "name"])
      .where("id", "in", [ids.silicone, ids.tape])
      .execute();
    const name = (id: string): string => names.find((product) => product.id === id)?.name ?? "";
    const customer = await app.db
      .selectFrom("customer")
      .select("name")
      .where("id", "=", customerIds.account)
      .executeTakeFirstOrThrow();
    expect(await keptAnswer(app.db, read.readingId)).toEqual({
      day: "2026-12-15",
      lines: [
        {
          written: name(ids.silicone),
          product: name(ids.silicone),
          quantity: 2,
          price: 3500,
          paymentMethod: "cash",
          customer: null,
        },
        {
          written: name(ids.tape),
          product: name(ids.tape),
          quantity: 1,
          price: 2000,
          paymentMethod: "account",
          customer: customer.name,
        },
      ],
    });
  });
});
