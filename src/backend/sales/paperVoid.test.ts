// RF-VE-08 RF-VE-09 (#483): voiding a sale of the notebook on a later day says whether its money was given back: it may have been loaded by
// mistake, and then no money moves. The rest is as any void: it is not sold, and its stock comes back.
import { describe, expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import type { ReportsData } from "@shared/reports/types";
import { expectedWith, soldTotal } from "@shared/sales/cashTotals";
import type { PaymentMethodId } from "@shared/sell/types";
import { addCustomers, addSale, customerIds, ids, testSales, type SalesApp } from "./salesFixtures";

const DAY = "2026-12-16";
const NEXT = "2026-12-17";

const shop = async (method: PaymentMethodId = "cash", isPaper = true): Promise<SalesApp> => {
  const app = await testSales();
  await addCustomers(app);
  await addSale(app, {
    ...{ id: "p1", total: 8000, paymentMethod: method, lines: [[ids.silicone, 2, 4000]] },
    ...(isPaper ? { soldAt: null } : {}),
    customerId: method === "account" ? customerIds.account : null,
  });
  app.setNow("2026-12-17T15:00:00.000Z");
  return app;
};
const voidIt = async (app: SalesApp, isMoneyBack?: boolean | null): Promise<string | null> => {
  const said = isMoneyBack === undefined ? {} : { isMoneyBack };
  const response = await app.post("void", { saleId: "p1", reason: "cargada por error", ...said });
  expect(response.status).toBe(200);
  return ((await response.json()) as { voidNote: string | null }).voidNote;
};
const kept = async (app: SalesApp): Promise<unknown> =>
  (await app.db.selectFrom("sale").select("is_void_money_back").executeTakeFirstOrThrow()).is_void_money_back;
const reported = async (app: SalesApp): Promise<unknown> => {
  const answer = await app.request("/api/reports/reports?month=2026-12");
  const { periods } = (await answer.json()) as ReportsData;
  return periods.month;
};

describe("a paper sale voided on a later day", () => {
  it("RF-VE-08: «No»: no money leaves today's cash; it is not sold any more, its stock comes back and it says so", async () => {
    const app = await shop();
    expect(await app.stock(ids.silicone)).toBe(12);
    expect(await voidIt(app, false)).toBe(
      "Anulada el 17/12 a las 12:00. Motivo: «cargada por error». No se devolvió la plata.",
    );
    expect(await app.stock(ids.silicone)).toBe(14);
    const [of, next] = [await app.day(DAY), await app.day(NEXT)];
    expect(next.moves).toEqual({ paid: [], givenBack: [] });
    expect(expectedWith(next, "cash", 1000)).toBe(1000);
    // Its day: not sold; its cash as it was, closed or not.
    expect([soldTotal(of.sales), expectedWith(of, "cash", 0)]).toEqual([0, 8000]);
    expect((await entriesOf(app.db)).at(-1)).toMatchObject({
      type: "sales.voided",
      changes: expect.arrayContaining([
        expect.objectContaining({
          table: "sale",
          fields: expect.objectContaining({ is_void_money_back: [null, 0] }),
        }),
      ]),
    });
  });

  it.each<PaymentMethodId>(["cash", "mp", "transfer"])(
    "RF-VE-09: «Sí», as an app from before that says nothing: it leaves today's cash by its means (%s)",
    async (method) => {
      for (const said of [true, undefined]) {
        const app = await shop(method);
        expect(await voidIt(app, said)).toBe("Anulada el 17/12 a las 12:00. Motivo: «cargada por error».");
        expect((await app.day(NEXT)).moves.givenBack).toEqual([{ paymentMethod: method, amount: 8000 }]);
        expect(await kept(app)).toBe(said ? 1 : null);
      }
    },
  );

  it("RF-RE-02: Reportes says the same with one answer or the other: it was not sold", async () => {
    const [yes, no] = [await shop(), await shop()];
    await voidIt(yes, true);
    await voidIt(no, false);
    expect(await reported(no)).toEqual(await reported(yes));
  });

  it("RF-VE-08: what was already returned left the cash when it was; «No» is only of the rest", async () => {
    const app = await shop();
    await app.post("return", { saleId: "p1", reason: "x", lines: [{ lineId: "p1-0", quantity: 1 }] });
    await voidIt(app, false);
    expect((await app.day(NEXT)).moves.givenBack).toEqual([{ paymentMethod: "cash", amount: 4000 }]);
  });
});

describe("where it is not asked, the answer changes nothing", () => {
  it.each([
    ["on account", "account", true],
    ["sold in Vender", "cash", false],
  ] as const)("RF-VE-08: %s", async (_, method, isPaper) => {
    const app = await shop(method, isPaper);
    expect(await voidIt(app, false)).not.toContain("No se devolvió");
    expect(await kept(app)).toBeNull();
    expect((await app.day(NEXT)).moves.givenBack).toEqual(
      method === "cash" ? [{ paymentMethod: "cash", amount: 8000 }] : [],
    );
  });

  it("RF-VE-09: a paper one, that same day: its money is not in that cash", async () => {
    const app = await shop();
    app.setNow("2026-12-16T20:00:00.000Z");
    expect(await voidIt(app, false)).not.toContain("No se devolvió");
    expect(await kept(app)).toBeNull();
    expect(expectedWith(await app.day(DAY), "cash", 0)).toBe(0);
  });
});

describe("the screen left open since the day before", () => {
  it("RF-VE-08: it did not ask, and says so: nothing is done, and it has to be said", async () => {
    const app = await shop();
    const unsaid = { saleId: "p1", reason: "cargada por error", moneyBack: [], isMoneyBack: null };
    const answer = await app.post("void", unsaid);
    expect([answer.status, await answer.json()]).toMatchObject([409, { code: "money_back_unsaid" }]);
    expect((await app.day(NEXT)).moves.givenBack).toEqual([]);
    expect((await app.day(DAY)).sales[0]?.voidNote).toBeNull();
    expect(await app.stock(ids.silicone)).toBe(12);
  });

  it("RF-VE-08: with nothing left to give back, or where it is not asked, it goes", async () => {
    const app = await shop();
    await app.post("return", { saleId: "p1", reason: "x", lines: [{ lineId: "p1-0", quantity: 2 }] });
    await voidIt(app, null);
    await voidIt(await shop("cash", false), null);
    await voidIt(await shop("account"), null);
  });

  it("RF-VE-08: voided twice, with two answers: the first one stays", async () => {
    const app = await shop("mp");
    await voidIt(app, false);
    const again = await app.post("void", { saleId: "p1", reason: "x", isMoneyBack: true });
    expect(again.status).toBe(409);
    expect((await app.day(NEXT)).moves.givenBack).toEqual([]);
  });
});
