// Cases of when a customer last bought, as the list says it (RF-CC-02).
import { expect, it } from "vitest";
import { lastPurchaseText } from "./lastPurchaseText";

it.each([
  ["never", null, "Todavía no compró"],
  ["today", "2026-12-16", "Hoy"],
  ["yesterday", "2026-12-15", "Ayer"],
  ["within sixty days", "2026-11-05", "Hace 41 días"],
  ["from sixty days on, in months", "2026-09-01", "Hace 3 meses"],
])("RF-CC-02: bought %s", (_, day, text) => {
  expect(lastPurchaseText(day, "2026-12-16")).toBe(text);
});
