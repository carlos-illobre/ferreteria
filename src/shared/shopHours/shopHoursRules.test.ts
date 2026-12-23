// The questions the copies ask the shop's hours (RF-CF-04, RF-CF-09, ADR-0048 §6), in Argentina's time (ADR-0023 §5).
import { describe, expect, it } from "vitest";
import { isShopOpen } from "./isShopOpen";
import { nextShopMoment } from "./nextShopMoment";
import { shopClosingOf } from "./shopClosingOf";
import { initialShopHours, type ShopHours } from "./shopHours";

const at = (text: string): Date => new Date(`${text}-03:00`);
const closed: ShopHours = [null, null, null, null, null, null, null];
// Monday to Friday from 9 to 17, Saturday from 9 to 13.
const withSaturday: ShopHours = [...initialShopHours.slice(0, 5), { opens: 540, closes: 780 }, null];

describe("the shop's hours", () => {
  // 2026-12-14 is a Monday; 2026-12-19, a Saturday; 2026-12-20, a Sunday.
  it.each([
    {
      name: "RF-CF-09: Monday at 10, open",
      hours: initialShopHours,
      instant: "2026-12-14T10:00:00",
      isOpen: true,
    },
    {
      name: "RF-CF-09: it opens at 9 sharp",
      hours: initialShopHours,
      instant: "2026-12-14T09:00:00",
      isOpen: true,
    },
    {
      name: "RF-CF-09: at 17 sharp it is closed",
      hours: initialShopHours,
      instant: "2026-12-14T17:00:00",
      isOpen: false,
    },
    {
      name: "RF-CF-09: before opening",
      hours: initialShopHours,
      instant: "2026-12-14T08:59:59",
      isOpen: false,
    },
    {
      name: "RF-CF-09: a day closed all day",
      hours: initialShopHours,
      instant: "2026-12-19T10:00:00",
      isOpen: false,
    },
    {
      name: "RF-CF-04: Saturday, when it opens then",
      hours: withSaturday,
      instant: "2026-12-19T10:00:00",
      isOpen: true,
    },
    { name: "RF-CF-09: no day open", hours: closed, instant: "2026-12-14T10:00:00", isOpen: false },
  ])("$name", ({ hours, instant, isOpen }) => {
    expect(isShopOpen(hours, at(instant))).toBe(isOpen);
  });

  it("ADR-0023 §5: 02:00 UTC on Tuesday is still Monday 23:00 in Argentina: closed", () => {
    expect(isShopOpen(initialShopHours, new Date("2026-12-15T02:00:00Z"))).toBe(false);
    expect(isShopOpen(initialShopHours, new Date("2026-12-15T14:00:00Z"))).toBe(true);
  });

  it.each([
    [
      "ADR-0048 §6: before opening, today's",
      initialShopHours,
      "2026-12-14T08:00:00",
      "opens",
      "2026-12-14T09:00:00",
    ],
    [
      "ADR-0048 §6: once open, tomorrow's",
      initialShopHours,
      "2026-12-14T09:00:00",
      "opens",
      "2026-12-15T09:00:00",
    ],
    [
      "ADR-0048 §6: on Friday after closing, Monday's",
      initialShopHours,
      "2026-12-18T18:00:00",
      "opens",
      "2026-12-21T09:00:00",
    ],
    [
      "ADR-0048 §6: while open, today's closing",
      initialShopHours,
      "2026-12-14T10:00:00",
      "closes",
      "2026-12-14T17:00:00",
    ],
    [
      "ADR-0048 §6: on a closed Sunday, Monday's closing",
      initialShopHours,
      "2026-12-20T10:00:00",
      "closes",
      "2026-12-21T17:00:00",
    ],
    [
      "ADR-0048 §6: open only on Saturday, a week later",
      [null, null, null, null, null, { opens: 540, closes: 780 }, null],
      "2026-12-19T13:00:00",
      "closes",
      "2026-12-26T13:00:00",
    ],
  ] as const)("%s", (...[, hours, after, moment, expected]) => {
    expect(nextShopMoment([...hours], at(after), moment)).toEqual(at(expected));
  });

  it("ADR-0023 §5: on Monday 23:30 in Argentina (Tuesday in UTC), the next opening is Tuesday 9", () => {
    expect(nextShopMoment(initialShopHours, new Date("2026-12-15T02:30:00Z"), "opens")).toEqual(
      at("2026-12-15T09:00:00"),
    );
  });

  it("RF-CF-09: with no day open there is no next opening nor closing", () => {
    expect(nextShopMoment(closed, at("2026-12-14T10:00:00"), "opens")).toBeNull();
    expect(nextShopMoment(closed, at("2026-12-14T10:00:00"), "closes")).toBeNull();
  });

  it.each([
    ["ADR-0048 §6: a day it opens, its own closing", withSaturday, "2026-12-19", "2026-12-19T13:00:00"],
    [
      "ADR-0048 §6: a day it does not open, the latest closing",
      withSaturday,
      "2026-12-20",
      "2026-12-20T17:00:00",
    ],
    ["ADR-0048 §6: Monday closes at 17", initialShopHours, "2026-12-14", "2026-12-14T17:00:00"],
  ] as const)("%s", (...[, hours, day, expected]) => {
    expect(shopClosingOf([...hours], day)).toEqual(at(expected));
  });

  it("ADR-0048 §6: with no day open there is no closing (the copy uses the fallback time)", () => {
    expect(shopClosingOf(closed, "2026-12-14")).toBeNull();
  });
});
