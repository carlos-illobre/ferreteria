// RF-SC-16, RF-SC-04: the sales a person has to decide, with every reason (ADR-0060 §5).
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { QueueAnswer } from "@modules/offline-queue/shared/types";
import { customerIds, ids, line } from "./sellFixtures";
import { wrenchSale, setUp, sold, anomalies, stockOf, sendSale } from "./offlineSaleFixtures";

describe("what a person has to decide (RF-SC-16)", () => {
  const reasonOf = async (app: TestApp): Promise<unknown> => (await anomalies(app))[0]?.data;

  const isKept = async (app: TestApp, answer: QueueAnswer, reasons: string[]): Promise<void> => {
    expect(answer).toEqual({ result: "review", answer: { doneAt: expect.any(String), reasons } });
    expect(await reasonOf(app)).toMatchObject({ reasons });
    expect(await sold(app)).toEqual([]);
    expect(await stockOf(app, ids.wrench)).toBe(3000);
  };

  it.each([
    ["is no sale", { lines: [] }, "malformed"],
    ["a product that is not there", { lines: [line("nothing")] }, "product_not_found"],
    ["a line without a price", { lines: [line(ids.wrench, { markup: null })] }, "line_without_price"],
    ["a customer who is not there", { customerId: "nobody" }, "customer_not_found"],
    [
      "on account, a customer who cannot",
      { paymentMethod: "account", customerId: customerIds.blocked },
      "account_not_allowed",
    ],
  ])("%s", async (_, change, reason) => {
    const { app, device } = await setUp();
    await isKept(app, await sendSale(device, change), [reason]);
  });

  it("RF-SC-04: without the permission to charge, and not for sale any more: both reasons together", async () => {
    const { app, device } = await setUp();
    await app.db.deleteFrom("user_role").execute();
    await app.db.updateTable("product").set({ status: "notForSale" }).where("id", "=", ids.wrench).execute();
    await isKept(app, await sendSale(device), ["no_permission", "not_for_sale"]);
  });

  it("RV-2: of every product, not only the first", async () => {
    const { app, device } = await setUp();
    await app.db.updateTable("product").set({ status: "notForSale" }).where("id", "=", ids.wrench).execute();
    const lines = [line(ids.wrench), line("gone"), line(ids.cable, { markup: null }), line("gone")];
    await isKept(app, await sendSale(device, { lines }), [
      ...["not_for_sale", "product_not_found"],
      "line_without_price",
    ]);
  });

  it("an id another sale already has", async () => {
    const { app, device } = await setUp();
    await sendSale(device);
    await app.db.deleteFrom("offline_entry").execute();
    const again = await sendSale(device);
    expect(again.result).toBe("review");
    expect(await reasonOf(app)).toMatchObject({ reasons: ["repeated"] });
    expect(await sold(app)).toHaveLength(1);
  });

  it("RNF-12: a failure of the server records nothing, and the next try does", async () => {
    const { app, device } = await setUp();
    const entry = device.seal({ data: wrenchSale });
    await app.db.schema.alterTable("customer").renameTo("away").execute();
    await expect(
      device.send(
        device.seal({ id: "019413f0-0000-7000-8000-000000000003", data: { ...wrenchSale, customerId: "x" } }),
      ),
    ).rejects.toThrow("500");
    await app.db.schema.alterTable("param").renameTo("away2").execute();
    await expect(device.send(entry)).rejects.toThrow("500");
    expect(await sold(app)).toEqual([]);
    await app.db.schema.alterTable("away2").renameTo("param").execute();
    expect((await device.send(entry)).result).toBe("recorded");
  });
});
