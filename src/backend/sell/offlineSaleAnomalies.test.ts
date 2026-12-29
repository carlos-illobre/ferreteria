// RF-SC-15, RF-SC-18, RF-SC-34: what does not match in a sale that arrived later opens its anomaly, and never stops it.
import { describe, expect, it } from "vitest";
import { wrenchSale, setUp, doneAt, sold, anomalies, sendSale } from "./offlineSaleFixtures";

describe("what does not match", () => {
  const nextDay = "2026-12-17T12:00:00.000Z";
  const another = "019413f0-0000-7000-8000-000000000002";

  it("RF-SC-34: several sales of yesterday open one anomaly", async () => {
    const { app, device } = await setUp();
    app.setNow(nextDay);
    await sendSale(device);
    await device.send(device.seal({ id: another, data: wrenchSale }));
    expect((await sold(app)).map(({ day }) => day)).toEqual(["2026-12-16", "2026-12-16"]);
    expect(await anomalies(app)).toEqual([
      {
        ...{ type: "offlineLate", subject: "Del 16/12", occurrences: 2 },
        data: { day: "2026-12-16", isCashClosed: false },
      },
    ]);
  });

  it.each([
    ["after it", "2026-12-16T16:00:00.000Z", ["offlineLate"]],
    ["before it", "2026-12-16T14:00:00.000Z", []],
  ])("RF-SC-18: the cash of its day was closed %s", async (_, closedAt, types) => {
    const { app, device } = await setUp();
    await app.db
      .insertInto("cash_register")
      .values({
        ...{ day: "2026-12-16", opened_at: "2026-12-16T12:00:00.000Z", opened_by: app.userId },
        ...{ change_cents: 0, closed_at: closedAt, closed_by: app.userId },
      })
      .execute();
    app.setNow("2026-12-16T17:00:00.000Z");
    await sendSale(device);
    expect((await anomalies(app)).map(({ type }) => type)).toEqual(types);
  });

  it("RF-SC-18: a time that cannot be is moved to a possible one and told", async () => {
    const { app, device } = await setUp();
    const entry = device.seal({ data: wrenchSale, doneAt: doneAt("2026-12-10T15:00:00.000Z") });
    await device.send(entry);
    expect((await sold(app))[0]?.sold_at).toBe("2026-12-16T15:00:00.000Z");
    expect((await anomalies(app)).map(({ type }) => type)).toEqual(["offlineTime"]);
  });
});
