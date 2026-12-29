// RF-RS-60 RNF-30: what may be written in each datum the accountant fills in.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { allRows } from "./settledFixtures";
import { type SettingId, settings } from "./settings";

const takes = (id: SettingId, content: unknown): boolean => v.safeParse(settings[id].schema, content).success;

describe("settings", () => {
  it("RF-RS-60: takes what comes proposed and what was invented for the tests", () => {
    expect(allRows.filter(({ setting, content }) => !takes(setting, content))).toEqual([]);
  });

  it.each<[SettingId, unknown]>([
    ["category", "salesZ"],
    ["seniorityFrom", "2026-02-30"],
    ["hours", { hours: 0, fullWeek: 48 }],
    ["hours", { hours: 49, fullWeek: 48 }],
    ["hours", { hours: 20.3, fullWeek: 48 }],
    ["agreedPay", { as: "net", cents: 0 }],
    ["agreedPay", { as: "none", cents: 1 }],
    ["agreedPay", { as: "net", cents: 1e14 }],
    ["agreedKind", "both"],
    ["healthInsurer", "Obra\u202E social"],
    ["healthInsurer", "Obra\nsocial"],
    ["healthInsurer", "  "],
    ["payroll", 0],
    ["payroll", 1.5],
    ["workRisk", { rate: 10_001, cents: 0 }],
    ["workRisk", { rate: 1 }],
    ["certificate", "yes"],
    ["law", {}],
    ["hoursInMonth", 0],
    ["choice.holidayOff", "sometimes"],
    ["bases", { least: 2, greatest: 1 }],
  ])("RNF-30: «%s» refuses %j", (id, content) => {
    expect(takes(id, content)).toBe(false);
  });
});
