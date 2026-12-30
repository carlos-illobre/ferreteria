// RF-RS-57 RF-RS-60 to RF-RS-62: how each datum the accountant fills in is asked, written and said.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { allRows } from "@modules/payslip/shared/settledFixtures";
import { type SettingId, settingIds, settings } from "@modules/payslip/shared/settings";
import { contentOf } from "./contentOf";
import { datumTexts } from "./datumTexts";
import { draftOf } from "./draftOf";
import { sayDatum } from "./sayDatum";

const say = (setting: SettingId | "scale", content: unknown, until: string | null = null): string =>
  sayDatum(setting, { content, until });

describe("each datum", () => {
  // The category and what the pay on top is are picked in windows of their own.
  it.each(settingIds.filter((id) => !["category", "agreedKind"].includes(id)))(
    "RF-RS-60: «%s» is asked, and what is written in its form is what is stored",
    (setting) => {
      const { content } = allRows.find((row) => row.setting === setting) ?? { content: undefined };
      const { fields, name, why } = datumTexts[setting];
      expect([name, why].every((text) => text.length > 0)).toBe(true);
      const written = contentOf(fields, draftOf(fields, { content, until: null }));
      expect(written?.content).toEqual(content);
      expect(v.is(settings[setting].schema, written?.content)).toBe(true);
      expect(say(setting, content)).not.toMatch(/undefined|null|NaN|object/);
    },
  );

  it.each<[SettingId | "scale", unknown, string]>([
    ["category", "salesB", "Vendedor B"],
    ["seniorityFrom", "2021-12-01", "01/12/2021"],
    ["hours", { hours: 48, fullWeek: 48 }, "48, jornada completa"],
    ["hours", { hours: 22.5, fullWeek: 48 }, "22,5 de 48"],
    ["agreedPay", { as: "none" }, "El del convenio"],
    ["agreedPay", { as: "net", cents: 190_000_000 }, "$ 1.900.000 en mano"],
    ["agreedPay", { as: "gross", cents: 190_000_050 }, "$ 1.900.000,50 en bruto"],
    ["agreedKind", { kind: "onAccount" }, "A cuenta de futuros aumentos"],
    ["agreedKind", { kind: "voluntary", extra: 100, pay: { as: "none" } }, "$ 1 · Adicional voluntario"],
    ["dues", { unionRate: 200, federationRate: 50 }, "2 % y 0,5 %"],
    ["collectsMoney", true, "Sí"],
    ["healthInsurer", null, "Sin el nombre: el recibo dice solo «Obra social»."],
    ["healthInsurer", "Obra Inventada", "Obra Inventada"],
    ["certificate", false, "No tiene"],
    ["payroll", 1, "1 persona"],
    ["workRisk", { rate: 300, cents: 176_500 }, "3 % más $ 1.765 por empleado"],
    ["hoursInMonth", 200, "Sueldo ÷ 200"],
    ["choice.partialMonth", "thirty", "Los días sobre 30"],
    ["bases", { least: 100, greatest: 200 }, "De $ 1 a $ 2"],
    ["scale", { name: "Acuerdo del 27/10/2026" }, "Acuerdo del 27/10/2026"],
  ])("RF-RS-61: «%s» says %j as «%s»", (setting, content, expected) => {
    expect(say(setting, content)).toBe(expected);
  });

  it("RF-RS-08: the contributions are said together, and a certificate with the month it ends in", () => {
    const { content } = allRows.find(({ setting }) => setting === "contributions") ?? {};
    expect(say("contributions", content)).toBe("18 %, menos $ 7.003,68 de la base");
    expect(say("certificate", true, "2027-04")).toBe("Vigente hasta 04/2027");
    expect(say("certificate", true)).toBe("Vigente");
  });
});

describe("what is typed", () => {
  const { fields } = datumTexts.agreedPay;

  it("RF-RS-57: the amount is asked only when there is an agreed pay", () => {
    expect(contentOf(fields, { as: "none", cents: "" })).toEqual({ content: { as: "none" } });
    expect(contentOf(fields, { as: "net", cents: "" })).toBeNull();
    expect(contentOf(fields, { as: "", cents: "1" })).toBeNull();
    expect(contentOf(fields, { as: "net", cents: "$ 1.900.000,5" })?.content).toEqual({
      ...{ as: "net", cents: 190_000_050 },
    });
  });

  it("RF-RS-08: a certificate may say when it ends", () => {
    const { fields: asked } = datumTexts.certificate;
    expect(contentOf(asked, { "": "true", until: "04/2027" })).toEqual({ content: true, until: "2027-04" });
    expect(contentOf(asked, { "": "true", until: "" })).toEqual({ content: true });
    expect(contentOf(asked, { "": "false", until: "04/2027" })).toEqual({ content: false });
    expect(contentOf(asked, {})).toBeNull();
    expect(draftOf(asked, { content: true, until: "2027-04" })).toEqual({ "": "true", until: "04/2027" });
    expect(draftOf(asked, { content: null, until: null })).toEqual({ "": "", until: "" });
  });

  it.each([
    ["1.765", 176_500],
    ["1765", 176_500],
    ["$ 7.003,68", 700_368],
    ["0,5", 50],
    ["1765.50", null],
    ["1.7", null],
    ["-3", null],
    ["", null],
    ["2,123", null],
  ])("RNF-30: «%s» is %s hundredths: a point is only for thousands", (typed, expected) => {
    const read = contentOf(datumTexts.lifeInsurance.fields, { "": typed });
    expect(read?.content ?? null).toBe(expected);
  });

  it.each(["", "31/02/2026", "2026-02-28", "1/2"])("RNF-30: «%s» is not a day", (typed) => {
    expect(contentOf(datumTexts.seniorityFrom.fields, { "": typed })).toBeNull();
  });

  it.each([
    ["200", 200],
    ["20,5", null],
    ["dos", null],
  ])("RNF-30: a count is whole: «%s»", (typed, expected) => {
    expect(contentOf(datumTexts.hoursInMonth.fields, { "": typed })?.content ?? null).toBe(expected);
  });

  it("RNF-30: hours go in halves; a month that is not one is not taken", () => {
    const hours = (typed: string): unknown =>
      contentOf(datumTexts.hours.fields, { hours: typed, fullWeek: "48" })?.content ?? null;
    expect([hours("22,5"), hours("22,3")]).toEqual([{ hours: 22.5, fullWeek: 48 }, null]);
    expect(contentOf(datumTexts.certificate.fields, { "": "true", until: "13/2027" })).toBeNull();
  });

  it("RF-RS-60: a health insurer left empty is an answer", () => {
    expect(contentOf(datumTexts.healthInsurer.fields, { "": "  " })).toEqual({ content: null });
  });
});
