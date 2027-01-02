// RF-AU-19 (CU-21, ADR-0050 §9): a value of a changed field reads as the rest of the app says it, by its unit.
import { describe, expect, it } from "vitest";
import { fieldValue } from "./fieldValue";

describe("fieldValue", () => {
  it.each([
    ["total_cents", 4_860_000, "$ 48.600"],
    ["list_price_e4", 12_500_000, "$ 1.250"],
    ["last_markup_e2", 5000, "50 %"],
    ["discount_chain", "[1000,550]", "10+5,5 %"],
    ["stock_milli", 12_500, "12,5"],
    ["is_counted", 1, "Sí"],
    ["can_use_account", 0, "No"],
    ["closed_at", "2026-12-16T15:00:00.000Z", "16/12/2026, 12:00"],
    ["paid_day", "2026-12-14", "14/12/2026"],
    ["day", "2026-12-14", "14/12/2026"],
    ["permission", "roles.manage", "Roles"],
    ["permission", "unknown.one", "unknown.one"],
    ["location", "Pasillo 3", "Pasillo 3"],
    ["elements", { a: 1 }, '{"a":1}'],
  ])("RF-AU-19: %s %j reads %s", (column, value, text) => {
    expect(fieldValue(column, value)).toBe(text);
  });
});
