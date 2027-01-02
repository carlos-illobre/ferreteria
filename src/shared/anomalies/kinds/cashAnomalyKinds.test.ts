// RF-VE-13, RF-VE-09, RF-AN-03: how the anomalies of a cash register that moved by itself read from what was stored.
import { expect, it } from "vitest";
import { cashAnomalyKinds as kinds } from "./cashAnomalyKinds";

const sale = { id: "s1", at: "2026-12-22T12:12:00.000Z", total: 2000 };

it("RF-VE-13: it opened, with its change; it closed, and nobody counted", () => {
  expect(kinds.cashAutoOpened.text({ day: "2026-12-22", sale, change: 1000 })).toBe(
    "Con la primera venta y un cambio de $ 1.000",
  );
  const closed = { day: "2026-12-21", sale, closedAt: "2026-12-21T21:42:00.000Z" };
  expect(kinds.cashAutoClosed.text(closed)).toBe("Nadie contó la plata de ese día");
});
