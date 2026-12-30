// RF-RS-20 to RF-RS-22, RF-RS-57, RF-RS-60 to RF-RS-64: from what the accountant filled in to a month's facts, and what stops it.
import { describe, expect, it } from "vitest";
import { calculate } from "./calculate";
import { receiptOf } from "./commerceMonth";
import { type SettingId, settings } from "./settings";
import { pendingOf, recordWith, rowOf, settle, totalsIn } from "./settledFixtures";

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
  const optional = (Object.keys(settings) as SettingId[]).filter((id) => settings[id].isOptional);
  const notAlways = new Set<string>([...optional, "agreedKind", "bases"]);
  const always = (Object.keys(settings) as SettingId[]).filter((id) => !notAlways.has(id));

  it("RF-RS-61: what may be left empty is never pending: neither is it missing nor asked to be confirmed", () => {
    expect(optional).toEqual(["healthInsurer"]);
    expect(settle(recordWith([], optional)).pending).toEqual([]);
  });

  it.each(always)("RF-RS-62: without «%s» confirmed there is something pending", (id) => {
    const pending = settle(recordWith([], [id])).pending;
    expect(pending.map(({ setting }) => setting)).toContain(id);
  });

  it("RF-RS-62: every counting choice comes proposed, and stops until it is confirmed", () => {
    const choices = always.filter((id) => id.startsWith("choice."));
    expect(choices).toHaveLength(14);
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
