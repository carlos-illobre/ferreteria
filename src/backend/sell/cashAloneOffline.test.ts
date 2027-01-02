// RF-VE-13, RF-VE-09, RF-SC-18: a sale made without internet belongs to its own day: that one opens if it had no cash register, and today's is
// neither opened nor closed by it.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cashDays,
  cashInstant,
  monday,
  tuesday,
  wednesday,
  type CashDays,
} from "@backend/app/cashAloneFixtures";
import { offlineDevice } from "@backend/app/offlineDeviceFixtures";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import { doneAt, setUp, wrenchSale } from "./offlineSaleFixtures";
import { ids, line, sale } from "./sellFixtures";

afterEach(() => vi.restoreAllMocks());

interface Shop extends CashDays {
  app: TestApp;
  sell: () => Promise<Response>;
  // Kept on a device whose key is from before, and sent now.
  arrives: (day: string, time: string) => Promise<void>;
}

const shop = async (): Promise<Shop> => {
  const { app } = await setUp();
  const days = cashDays(app);
  days.at(monday, "07:00");
  const device = await offlineDevice(app);
  let sent = 0;
  return {
    ...{ ...days, app },
    sell: () => app.request("/api/sell/charge", postJson(sale([line(ids.wrench)]))),
    arrives: async (day, time) => {
      const id = `019413f0-0000-7000-8000-${String((sent += 1)).padStart(12, "0")}`;
      const entry = device.seal({ id, data: wrenchSale, doneAt: doneAt(cashInstant(day, time)) });
      expect((await device.send(entry)).result).toBe("recorded");
    },
  };
};

describe("a sale that arrives later", () => {
  it("RF-VE-13: today's first one opens today at the time it was made, and closes the one left open", async () => {
    const { at, act, day, arrives } = await shop();
    await act("open", { day: monday, time: "08:00", change: 1000 });
    at(tuesday, "14:00");
    await arrives(tuesday, "09:12");
    expect((await day(tuesday)).opening).toMatchObject({ time: "09:12", change: 1000, isAutomatic: true });
    expect((await day(monday)).uncounted).toMatchObject({ time: "08:00", closedWith: "none" });
  });

  it("RF-VE-13: one of a past day without cash register opens that day's, not today's; the next sale closes it", async () => {
    const { at, day, sell, arrives, open } = await shop();
    at(wednesday, "08:10");
    await arrives(tuesday, "18:30");
    expect(await day(tuesday)).toMatchObject({ opening: { time: "18:30" }, uncounted: null });
    expect((await day(wednesday)).opening).toBeNull();
    at(wednesday, "08:20");
    await sell();
    expect((await day(tuesday)).uncounted).toMatchObject({ time: "18:30", expected: 18_000, late: null });
    expect((await day(wednesday)).opening).toMatchObject({ time: "08:20" });
    expect(await open()).toHaveLength(3);
  });

  it("RF-VE-13: one of a past day leaves today's open, and counts in its own that is still open", async () => {
    const { at, act, day, sell, arrives } = await shop();
    at(tuesday, "08:00");
    await act("open", { day: tuesday, time: "08:00", change: 0 });
    at(wednesday, "08:00");
    await act("open", { day: wednesday, time: "08:00", change: 0 });
    await arrives(tuesday, "17:00");
    await arrives(tuesday, "18:30");
    expect((await day(wednesday)).uncounted).toBeNull();
    await sell();
    expect((await day(tuesday)).uncounted).toMatchObject({ time: "18:30", expected: 36_000, late: null });
  });

  it("RF-SC-18: if its day had closed by itself, it says what arrived later; counted then, it is in the count", async () => {
    const { app, at, act, day, sell, arrives, close } = await shop();
    at(tuesday, "08:00");
    await act("open", { day: tuesday, time: "08:00", change: 0 });
    at(wednesday, "08:00");
    await sell();
    at(wednesday, "08:30");
    await arrives(tuesday, "18:30");
    const late = { count: 1, amounts: [{ paymentMethod: "cash", amount: 18_000 }] };
    expect((await day(tuesday)).uncounted).toEqual({ time: "08:00", closedWith: "none", expected: 0, late });
    const row = app.db.selectFrom("anomaly").select("data").where("type", "=", "offlineLate");
    expect(JSON.parse(String((await row.executeTakeFirstOrThrow()).data))).toEqual({
      ...{ day: tuesday, isCashClosed: true },
    });
    at(wednesday, "09:00");
    expect(await close(tuesday, 18_000)).toMatchObject({ differences: [], late: null });
  });
});
