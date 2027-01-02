// RF-VE-09, RF-VE-13: a day left open closes by itself, uncounted, before the first sale of a later one, and it is told in Anomalías.
import { afterEach, describe, expect, it, vi } from "vitest";
import { monday, tuesday, wednesday } from "@backend/app/cashAloneFixtures";
import { postJson } from "@backend/app/postJson";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { cashShop, leftOpen, saleIdOf } from "./cashShopFixtures";
import { addCustomers, customerIds, ids, line, sale } from "./sellFixtures";

afterEach(() => vi.restoreAllMocks());

describe("a day left open", () => {
  it("RF-VE-09: closes with its last sale, uncounted, with what each method should have; then the day opens", async () => {
    const { app, at, day, sell } = await leftOpen();
    at(tuesday, "09:12");
    await sell(2000);
    expect(await day(monday)).toMatchObject({
      close: null,
      uncounted: { time: "18:42", closedWith: "sale", expected: 9000, late: null },
    });
    const kept = await app.db
      .selectFrom("cash_expected")
      .select(["payment_method", "expected_cents"])
      .where("expected_cents", ">", 0)
      .orderBy("payment_method")
      .execute();
    expect(kept).toEqual([
      { payment_method: "cash", expected_cents: 400_000 },
      { payment_method: "mp", expected_cents: 500_000 },
    ]);
    // The version before reads only these: it is open and nobody counted it, never that it matched.
    const register = app.db.selectFrom("cash_register").select(["closed_at", "closed_by"]);
    expect(await register.where("day", "=", monday).execute()).toEqual([
      { closed_at: null, closed_by: null },
    ]);
    expect(await app.db.selectFrom("cash_count").selectAll().execute()).toEqual([]);
    expect((await day(tuesday)).opening).toMatchObject({ time: "09:12", change: 1000 });
  });

  it("RF-VE-09: Anomalías tells both, with the sale that did it and where to count", async () => {
    const { app, at, sell } = await leftOpen();
    at(tuesday, "09:12");
    const saleId = await saleIdOf(await sell(2000));
    const sold = `/sales?day=2026-12-22&sale=${saleId}`;
    const cash = (await shownAnomalies(app))
      .filter(({ kind }) => kind === "cash")
      .sort((one, other) => one.title.localeCompare(other.title));
    expect(cash).toMatchObject([
      {
        ...{ title: "La caja se abrió sola", what: "Caja del 22/12", who: "user@example.com" },
        ...{ alt: "Ver la venta", origin: sold },
        detail: {
          facts: [
            ["Se abrió", "mar\u00a022/12\u00a009:12"],
            ["Con la venta", "$ 2.000"],
            ["Cambio al abrirse", "$ 1.000"],
          ],
        },
      },
      {
        ...{ title: "La caja se cerró sola, sin contar", what: "Caja del 21/12", who: "user@example.com" },
        ...{ alt: "Ir a contarla", origin: "/sales?day=2026-12-21" },
        detail: {
          note: expect.stringContaining("Nadie contó la plata"),
          facts: [
            ["Se cerró", "Con la última venta · lun\u00a021/12\u00a018:42"],
            ["Tendría que haber", "$ 9.000"],
            ["Efectivo", "$ 4.000"],
            ["Mercado Pago", "$ 5.000"],
            ["La cerró la venta", "mar\u00a022/12\u00a009:12 · $ 2.000"],
          ],
          saleLink: { path: sold },
        },
      },
    ]);
  });

  it("RF-VE-09: what moved that day after its last sale is its own, and not «llegó después»", async () => {
    const { app, at, act, day, sell } = await leftOpen();
    await addCustomers(app);
    const body = sale([line(ids.wrench, { manualPrice: 7000 })], {
      ...{ paymentMethod: "account", customerId: customerIds.account },
    });
    at(monday, "18:50");
    await app.request("/api/sell/charge", postJson(body));
    at(monday, "19:30");
    await app.request(
      "/api/customers/charge",
      postJson({ customerId: customerIds.account, amount: 7000, method: "cash" }),
    );
    const voided = (await day(monday)).sales.find(({ paymentMethod }) => paymentMethod === "mp");
    await act("void", { saleId: voided?.id, reason: "x" });
    at(tuesday, "09:12");
    await sell(2000);
    expect((await day(monday)).uncounted).toEqual({
      time: "18:50",
      closedWith: "sale",
      expected: 11_000,
      late: null,
    });
  });

  it("RF-VE-09: the last sale counts also when it was voided; without any, it closes when it was opened", async () => {
    const { at, act, day, sell } = await cashShop();
    at(monday, "08:00");
    await act("open", { day: monday, time: "08:30", change: 500 });
    at(tuesday, "11:00");
    const saleId = await saleIdOf(await sell(2000));
    await act("void", { saleId, reason: "x" });
    at(wednesday, "09:00");
    await sell(2000);
    expect((await day(monday)).uncounted).toEqual({
      time: "08:30",
      closedWith: "none",
      expected: 500,
      late: null,
    });
    // Voided, its cash register stays as it opened.
    expect(await day(tuesday)).toMatchObject({
      opening: { time: "11:00" },
      uncounted: { time: "11:00", closedWith: "sale", expected: 500 },
    });
  });

  it("RF-VE-09: every one left open closes, once, and a later sale tells nothing again", async () => {
    const { at, act, sell, open } = await cashShop();
    at(wednesday, "09:00");
    for (const day of [monday, tuesday]) await act("open", { day, time: "08:00", change: 0 });
    await sell(1000);
    await sell(1000);
    expect(await open()).toEqual([
      "cashAutoClosed 2026-12-21",
      "cashAutoClosed 2026-12-22",
      "cashAutoOpened 2026-12-23",
    ]);
  });
});
