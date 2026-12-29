// RF-RS-20 to RF-RS-22, RF-RS-57, RF-RS-60 to RF-RS-64: from what the accountant filled in to a month's facts, and what stops it.
import { describe, expect, it } from "vitest";
import { calculate } from "./calculate";
import { receiptOf } from "./commerceMonth";
import type { Month } from "./monthTypes";
import { factoryScale } from "./scaleContent";
import { type SettingId, settings } from "./settings";
import { allRows, december, pendingOf, recordWith, rowOf, settle, totalsIn } from "./settledFixtures";
import type { SettingRow } from "./settledRows";

describe("settleMonth: with everything confirmed", () => {
  it("RF-RS-60: nothing is pending, and the receipt is the one of those facts", () => {
    const { facts, pending } = settle(recordWith());
    expect(pending).toEqual([]);
    expect(calculate(facts).lines).toMatchObject(
      (calculate(receiptOf()).lines ?? []).map(({ id, cents, base }) => ({ id, cents, base })),
    );
  });

  it("RF-RS-60: next month it asks for nothing again", () => {
    expect(pendingOf(recordWith(), "2027-01")).toEqual([]);
  });

  it("RF-RS-22: when something ends, it is asked for again", () => {
    expect(pendingOf(recordWith(), "2027-03")).toEqual(["lifeInsurance: missing"]);
    expect(pendingOf(recordWith(), "2027-05")).toEqual(["dues: missing", "lifeInsurance: missing"]);
    expect(pendingOf(recordWith(), "2027-06")).toContain("scale: missing");
  });
});

describe("settleMonth: with something not confirmed", () => {
  const always = (Object.keys(settings) as SettingId[]).filter((id) => !["agreedKind", "bases"].includes(id));

  it.each(always)("RF-RS-62: without «%s» confirmed there is something pending", (id) => {
    const pending = settle(recordWith([], [id])).pending;
    expect(pending.map(({ setting }) => setting)).toContain(id);
  });

  it("RF-RS-62: every counting choice comes proposed, and stops until it is confirmed", () => {
    const choices = always.filter((id) => id.startsWith("choice."));
    expect(choices).toHaveLength(12);
    expect(pendingOf(recordWith([], choices))).toEqual(choices.map((id) => `${id}: proposed`));
  });

  it("RF-RS-62: with only proposals missing the draft is worked out all the same", () => {
    const record = recordWith([], ["category", "hours", "law", "choice.holidayOff"]);
    expect(totalsIn(record)).toEqual(totalsIn(recordWith()));
  });

  it("RF-RS-22: the scale that comes with the application is a proposal too", () => {
    const record = { ...recordWith(), scales: [] };
    expect(settle(record).pending).toMatchObject([{ setting: "scale", state: "proposed" }]);
    expect(totalsIn(record)).toEqual(totalsIn(recordWith()));
  });

  it("RF-RS-61: what is missing says what it is proposed, if anything", () => {
    const { pending } = settle(recordWith([], ["category", "workRisk"]));
    expect(pending).toMatchObject([
      { setting: "category", state: "proposed", content: "salesB" },
      { setting: "workRisk", state: "missing", content: null },
    ]);
  });

  it("RF-RS-60: the split of the contributions is proposed once the certificate and the payroll are known", () => {
    expect(pendingOf(recordWith([], ["contributions", "certificate"]))).toEqual([
      ...["certificate: missing", "contributions: missing"],
    ]);
    expect(pendingOf(recordWith([], ["contributions"]))).toEqual(["contributions: proposed"]);
  });

  it("RF-RS-64: a cashier is not asked whether they collect money; the month asks for the amount", () => {
    const record = recordWith([rowOf("category", "cashierA")], ["collectsMoney"]);
    expect(pendingOf(record)).toEqual([]);
    expect(calculate(settle(record).facts).missing).toEqual(["cashShortage"]);
  });
});

describe("settleMonth: each value in its months", () => {
  it("RF-RS-63: a change counts from its month on, and the months before keep theirs", () => {
    const [first] = allRows.filter(({ setting }) => setting === "category");
    const record = recordWith([
      { ...rowOf("category", "salesB"), ...first },
      rowOf("category", "salesC", { version: 2, from: "2027-02" }),
    ]);
    const basicIn = (month: Month): number | undefined =>
      calculate(settle(record, month).facts).lines?.find(({ id }) => id === "basic")?.cents;
    expect([december, "2027-01", "2027-02"].map(basicIn)).toEqual([132309100, 134309100, 137206100]);
  });

  it("RF-RS-20: a new scale counts in the months it has, and the old one in its own", () => {
    const months = 3;
    const raised = Object.fromEntries(
      Object.entries(factoryScale.basics).map(([id, basics]) => [
        id,
        basics.slice(0, months).map(() => 200_000_000),
      ]),
    );
    const content = {
      ...{ ...factoryScale, name: "Acuerdo inventado", from: "2027-06", basics: raised },
      ...{ raise: [0, 0, 0], recovery: [0, 0, 0], windows: [1, 1, 1] },
    };
    const record = { ...recordWith(), scales: [...recordWith().scales, { version: 2, content }] };
    expect(totalsIn(record).net).toBe(totalsIn(recordWith()).net);
    expect(pendingOf(record, "2027-07")).not.toContain("scale: missing");
    expect(settle(record, "2027-07").facts.values.basic).toContainEqual(
      expect.objectContaining({ from: "2027-07", value: 200_000_000, source: factoryScale.source }),
    );
  });

  it("RF-RS-22: the greatest base is asked for only near it, and confirmed only then", () => {
    const rich = rowOf("agreedPay", { as: "gross", cents: 600_000_000 });
    const record = recordWith(
      [rich, rowOf("agreedKind", "voluntary"), rowOf("incomeTaxFrom", 9_000_000_000)],
      ["bases"],
    );
    expect(pendingOf(record)).toEqual(["bases: proposed"]);
    expect(pendingOf(record, "2027-01")).toEqual(["bases: missing"]);
    const january = rowOf(
      "bases",
      { least: 16_000_000, greatest: 510_000_000 },
      { from: "2027-01", until: "2027-01" },
    );
    expect(pendingOf({ ...record, rows: [...record.rows, january] }, "2027-01")).toEqual([]);
    expect(pendingOf(recordWith([], ["bases"]))).toEqual([]);
  });

  it("RF-RS-20: a base written again for the same month takes the place of the one before", () => {
    const [first, second] = [500_000_000, 100_000_000].map((greatest, at) =>
      rowOf("bases", { least: 16_000_000, greatest }, { until: december, version: at + 1 }),
    ) as [SettingRow, SettingRow];
    const pensionOn = (rows: SettingRow[]): number | undefined =>
      calculate(settle(recordWith(rows)).facts).lines?.find(({ id }) => id === "pension")?.base;
    expect(pensionOn([first])).toBe(150_501_601);
    expect([pensionOn([first, second]), pensionOn([second, first])]).toEqual([100_000_000, 100_000_000]);
  });
});
