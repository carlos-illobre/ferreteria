// RF-VE-13: the first sale of a day opens its cash register, in its own transaction, and it is told in Anomalías.
import { afterEach, describe, expect, it, vi } from "vitest";
import { monday, tuesday } from "@backend/app/cashAloneFixtures";
import { eventText, openChannel } from "@backend/app/eventsFixtures";
import { postJson } from "@backend/app/postJson";
import { knownClock } from "@backend/app/sureClockFixtures";
import { cashShop } from "./cashShopFixtures";
import { addCustomers, customerIds, ids, line, sale } from "./sellFixtures";

afterEach(() => vi.restoreAllMocks());

describe("the first sale of the day", () => {
  it("RF-VE-13: opens it at its own time with the change of the last opening; the next ones change nothing", async () => {
    const { at, act, day, sell, open } = await cashShop();
    at(monday, "08:00");
    await act("open", { day: monday, time: "08:00", change: 25_000 });
    await act("close", { day: monday, counted: [{ paymentMethod: "cash", amount: 25_000 }] });
    at(tuesday, "09:12");
    await sell(3000);
    at(tuesday, "10:00");
    await sell(4000);
    const opening = { time: "09:12", by: "user@example.com", change: 25_000, isAutomatic: true };
    expect(await day(tuesday)).toMatchObject({ opening, close: null, uncounted: null });
    expect(await open()).toEqual(["cashAutoOpened 2026-12-22"]);
  });

  it("RF-VE-13: one a person opened stays as it is, and nothing is told", async () => {
    const { at, act, day, sell, open } = await cashShop();
    at(tuesday, "08:00");
    await act("open", { day: tuesday, time: "08:00", change: 100 });
    await sell(3000);
    expect((await day(tuesday)).opening).toEqual({ time: "08:00", by: "user@example.com", change: 100 });
    expect(await open()).toEqual([]);
  });

  it("RF-VE-13: two first sales at once open it once; the same one sent twice, too", async () => {
    const { app, sell, open } = await cashShop();
    const key = { "Idempotency-Key": "sale-1" };
    const body = sale([line(ids.wrench)]);
    await Promise.all([sell(3000), sell(4000), app.request("/api/sell/charge", postJson(body, key))]);
    await app.request("/api/sell/charge", postJson(body, key));
    expect(await app.db.selectFrom("sale").select("id").execute()).toHaveLength(3);
    expect(await app.db.selectFrom("cash_register").select("day").execute()).toEqual([{ day: "2026-12-16" }]);
    expect(await open()).toEqual(["cashAutoOpened 2026-12-16"]);
  });

  it("RF-VE-13: a sale that is refused opens and closes nothing", async () => {
    const { app, at, act, day, open } = await cashShop();
    await addCustomers(app);
    at(monday, "08:00");
    await act("open", { day: monday, time: "08:00", change: 0 });
    at(tuesday, "09:00");
    const refused = sale([line(ids.wrench)], { paymentMethod: "account", customerId: customerIds.plain });
    expect((await app.request("/api/sell/charge", postJson(refused))).status).toBe(409);
    expect([(await day(monday)).uncounted, (await day(tuesday)).opening, await open()]).toEqual([
      null,
      null,
      [],
    ]);
  });

  it("RF-VE-13: who sells without «Caja» opens it too, and it says who", async () => {
    const { app, sell, day } = await cashShop();
    await app.db.deleteFrom("role_permission").where("permission", "=", "cash.manage").execute();
    expect((await sell(3000)).status).toBe(200);
    expect((await day("2026-12-16")).opening).toMatchObject({ isAutomatic: true, by: "user@example.com" });
  });

  it("RF-VE-13: a screen that is open hears of it", async () => {
    const { app, sell } = await cashShop();
    const channel = await openChannel(app);
    await channel.next();
    await sell(3000);
    const heard = [await channel.next(), await channel.next()].join("");
    expect(heard).toContain(eventText("saleRecorded", {}));
    await channel.close();
  });
});

describe("a clock that jumped (RNF-33)", () => {
  it.each([
    ["ahead", "2026-12-23T12:00:00.000Z"],
    ["behind", "2026-12-18T15:00:00.000Z"],
  ])(
    "RF-VE-13: %s, it sells, and neither opens nor closes until it goes a day without another",
    async (_, jumped) => {
      const { app, at, day, sell, open } = await cashShop();
      at(monday, "10:00");
      await knownClock(app.db, "2026-12-21T13:00:00.000Z");
      await sell(1000);
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      app.setNow(jumped);
      expect((await sell(1000)).status).toBe(200);
      expect(await app.db.selectFrom("cash_register").select("day").execute()).toEqual([{ day: monday }]);
      expect((await day(monday)).uncounted).toBeNull();
      expect(await open()).toEqual(["cashAutoOpened 2026-12-21"]);
    },
  );

  it("RF-VE-13: once it goes a day without another, they move by themselves again", async () => {
    const { app, at, day, sell } = await cashShop();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    at(monday, "10:00");
    await knownClock(app.db, "2026-12-16T13:00:00.000Z");
    await sell(1000);
    expect((await day(monday)).opening).toBeNull();
    at(tuesday, "10:00");
    await sell(1000);
    expect((await day(tuesday)).opening).toMatchObject({ time: "10:00" });
  });
});
