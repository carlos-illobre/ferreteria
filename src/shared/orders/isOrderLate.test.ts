// Cases of a late order (CU-12, RF-CO-06).
import { describe, expect, it } from "vitest";
import { isOrderLate } from "./isOrderLate";
import type { Order, OrderStatus } from "./types";

const order = (status: OrderStatus): Order => ({ status, expectedOn: "2026-12-10" }) as Order;

describe("isOrderLate", () => {
  it.each([
    {
      name: "RF-CO-06: sent, and the days passed since it was expected",
      each: order("sent"),
      today: "2026-12-12",
      isLate: true,
    },
    {
      name: "RF-CO-06: sent, still within the days",
      each: order("sent"),
      today: "2026-12-11",
      isLate: false,
    },
    {
      name: "RF-CO-06: partly received is not late: something came",
      each: order("partial"),
      today: "2026-12-20",
      isLate: false,
    },
    { name: "RF-CO-06: a draft is not late", each: order("draft"), today: "2026-12-20", isLate: false },
  ])("$name", ({ each, today, isLate }) => {
    expect(isOrderLate(each, today, 2)).toBe(isLate);
  });
});
