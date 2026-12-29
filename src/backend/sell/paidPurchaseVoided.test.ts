// RF-VE-08, RF-CC-05: a purchase on account the customer paid, in whole or in part, is voided: the money goes
// back to the customer by the means it was paid with, and what else the customer owes stays as it was.
import { describe, expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import type { AuditEntryDetail } from "@modules/audit/shared/types";
import { postJson } from "@backend/app/postJson";
import { holdOnly } from "@backend/app/permissionFixtures";
import type { SalesDay } from "@shared/sales/types";
import type { CustomerData } from "@shared/customers/types";
import { debtShop, type DebtShop } from "./debtShopFixtures";
import { customerIds, ids } from "./sellFixtures";

// The wrench by hand at $ 12.000 each; its list that day is $ 9.420,10.
const wrench = (quantity: number) => ({ productId: ids.wrench, quantity, price: 12_000 });
const raise = (shop: DebtShop, by: number) =>
  shop.importList({ productId: ids.wrench, price: 9420.1 * by, at: "2026-12-16T15:30:00.000Z" });

const paymentsOf = async ({ app }: DebtShop) => {
  const response = await app.request(`/api/customers/customer/${customerIds.account}`);
  return ((await response.json()) as CustomerData).account.payments;
};
const noteOf = async ({ app }: DebtShop, saleId: string) => {
  const day = (await (await app.request("/api/sales/day?date=2026-12-16")).json()) as SalesDay;
  return day.sales.find(({ id }) => id === saleId)?.voidNote;
};
const refunds = ({ app }: DebtShop) =>
  app.db.selectFrom("account_refund").select(["amount_cents", "day"]).orderBy("amount_cents").execute();

describe("voiding a purchase on account already paid", () => {
  it("RF-VE-08: paid whole, all of it is given back, the day it is voided", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(1));
    await shop.pay(12_000);
    shop.app.setNow("2026-12-17T15:00:00.000Z");
    expect((await shop.voidSale(saleId)).status).toBe(200);
    expect(await refunds(shop)).toEqual([{ amount_cents: 1_200_000, day: "2026-12-17" }]);
    expect([await shop.debt(), await shop.kept()]).toEqual([0, { cash: 0, mp: 0, transfer: 0 }]);
    expect(await noteOf(shop, saleId)).toBe(
      "Anulada el 17/12 a las 12:00. Motivo: «Se arrepintió». Se devolvieron $ 12.000 en efectivo.",
    );
    expect((await paymentsOf(shop))[0]).toMatchObject({
      amount: 12_000,
      covered: "Compra del 16/12. Se devolvieron $ 12.000 el 17/12",
    });
  });

  it("RF-VE-08: paid in part by two means, each gets back its own", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(2));
    await shop.pay(5000, "cash");
    await shop.pay(7000, "mp");
    await shop.voidSale(saleId);
    expect([await shop.debt(), await shop.kept()]).toEqual([0, { cash: 0, mp: 0, transfer: 0 }]);
    expect(await noteOf(shop, saleId)).toContain(
      "Se devolvieron $ 5.000 en efectivo y $ 7.000 por Mercado Pago.",
    );
  });

  it("RF-VE-08: of a payment that covered several purchases, only what it paid of the voided one", async () => {
    const shop = await debtShop();
    const first = await shop.buyOnPaper(wrench(1), "2026-12-14");
    await shop.buyOnPaper(wrench(2), "2026-12-15");
    await shop.pay(20_000);
    expect(await shop.debt()).toBe(16_000);
    await shop.voidSale(first);
    // The other one is owed as it was: the money is not used for it.
    expect([await shop.debt(), (await shop.kept()).cash]).toEqual([16_000, 8000]);
    expect((await paymentsOf(shop))[0]?.covered).toBe(
      "Compras del 14/12, 15/12 (en parte). Se devolvieron $ 12.000 el 16/12",
    );
  });

  it("RF-VE-08, RF-CC-04: the price rose since: what was paid is given back, not what it is worth today", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(1));
    await shop.pay(12_000);
    await raise(shop, 2);
    await shop.voidSale(saleId);
    expect(await refunds(shop)).toMatchObject([{ amount_cents: 1_200_000 }]);
  });

  it("RF-VE-08: nothing paid, nothing given back", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(1));
    await shop.voidSale(saleId);
    expect(await refunds(shop)).toEqual([]);
    expect(await noteOf(shop, saleId)).toBe("Anulada a las 12:00. Motivo: «Se arrepintió».");
  });

  it("ADR-0028 §6: the same request again, or voided again, gives it back once", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(1));
    await shop.pay(12_000);
    const send = () =>
      shop.app.request(
        "/api/sales/void",
        postJson(
          { saleId, reason: "x", moneyBack: [{ method: "cash", amount: 12_000 }] },
          { "Idempotency-Key": "void-paid" },
        ),
      );
    expect([(await send()).status, (await send()).status, (await shop.voidSale(saleId)).status]).toEqual([
      200, 200, 409,
    ]);
    expect(await refunds(shop)).toHaveLength(1);
  });

  it("RF-VE-08: a payment since the window said it: nothing is voided nor given back", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(1));
    await shop.pay(5000);
    const told = [{ method: "cash", amount: 5000 }];
    await shop.pay(1000, "mp");
    const refused = async (body: object) => {
      const response = await shop.app.request("/api/sales/void", postJson({ saleId, reason: "x", ...body }));
      return [response.status, ((await response.json()) as { code: string }).code];
    };
    expect(await refused({ moneyBack: told })).toEqual([409, "refund_changed"]);
    // Not said at all, neither.
    expect(await refused({})).toEqual([409, "refund_changed"]);
    expect([await refunds(shop), await shop.debt(), await noteOf(shop, saleId)]).toEqual([[], 6000, null]);
  });

  it("RF-CC-03, RF-VE-08: one of two purchases voided, a screen that still shows both cannot charge both", async () => {
    const shop = await debtShop();
    const first = await shop.buyOnPaper(wrench(1), "2026-12-14");
    await shop.buyOnPaper(wrench(2), "2026-12-15");
    await shop.voidSale(first);
    const charge = { customerId: customerIds.account, amount: 36_000, method: "cash" };
    expect((await shop.app.request("/api/customers/charge", postJson(charge))).status).toBe(409);
    expect([await shop.debt(), (await shop.holds("2026-12-16")).cash]).toEqual([24_000, 0]);
    await shop.pay(24_000);
    expect([await shop.debt(), (await shop.holds("2026-12-16")).cash]).toEqual([0, 24_000]);
  });

  it("RF-US-15: without «Anular y devolver», nothing is voided, given back nor said", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(1));
    await shop.pay(12_000);
    await holdOnly(shop.app, ["sales.view"]);
    const send = async (action: string, body: object) =>
      (await shop.app.request(`/api/sales/${action}`, postJson({ saleId, reason: "x", ...body }))).status;
    const asked = await shop.app.request(`/api/sales/accountPaid?saleId=${saleId}`);
    const lines = [{ lineId: "any", quantity: 1 }];
    const statuses = [await send("void", {}), await send("return", { lines })];
    expect([...statuses, asked.status]).toEqual([403, 403, 403]);
    expect(await refunds(shop)).toEqual([]);
  });

  it("RF-AU-05: the audit keeps what was given back", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(1));
    await shop.pay(12_000);
    await shop.voidSale(saleId);
    const { changes } = (await entriesOf(shop.app.db)).at(-1) as AuditEntryDetail;
    expect(changes).toContainEqual(
      expect.objectContaining({
        table: "account_refund",
        fields: expect.objectContaining({ amount_cents: [null, 1_200_000] }),
      }),
    );
  });
});
