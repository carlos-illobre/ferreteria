// ADR-0023 §5: the time and the day at the shop, whatever the zone of the device.
import { expect, it } from "vitest";
import { shopTime } from "./shopTime";

it("RF-SC-12: 02:05 in UTC is 23:05 of the day before there", () => {
  const instant = new Date("2026-12-17T02:05:00.000Z");
  expect([shopTime.dayOf(instant), shopTime.clockOf(instant)]).toEqual(["2026-12-16", "23:05"]);
});
