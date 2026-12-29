// RF-RS-13 RF-RS-16: every line says where it comes from, and what is asked of a month is what can move this person's pay.
import { describe, expect, it } from "vitest";
import { type Asked, inventedValue, receiptOf } from "./commerceMonth";
import { withIncomeTax } from "./withIncomeTax";
import { askedAmounts, askedNews } from "./askedMonth";
import { howText } from "./howText";

const insured = { agreementLife: inventedValue(638100), incomeTaxFrom: inventedValue(400_000_000) };
const saidIn = (asked: Asked): Record<string, string> => {
  const facts = receiptOf({ ...asked, values: { ...insured, ...asked.values } });
  const lines = withIncomeTax(facts).lines ?? [];
  return Object.fromEntries(lines.map((line) => [line.id, howText({ facts, line, category: "Vendedor B" })]));
};

describe("where a line comes from", () => {
  it("RF-RS-16: a whole month", () => {
    const said = saidIn({
      news: { absences: 1, extraMinutes50: 90, extraMinutes100: 60, holidays: 1, holidaysOff: 1 },
    });
    expect(said).toMatchObject({
      basic: "Vendedor B, escala de diciembre de 2026",
      seniority: "1 % por año × 5 años",
      attendance: "Lo remunerativo ÷ 12; hasta una falta",
      absence: "Sueldo ÷ 30 por día",
      holiday: "Sueldo ÷ 25 por día",
      extra50: "Sueldo ÷ 200 × 1,5 por hora",
      extra100: "Sueldo ÷ 200 × 2 por hora",
      extra50Fixed: "Lo no remunerativo ÷ 200 × 1,5 por hora",
      raise: "Suma de la escala de diciembre de 2026",
      raiseSeniority: "1 % por año sobre esa suma",
      raiseAttendance: "Esa suma y su antigüedad ÷ 12; hasta una falta",
      pension: "11 % de lo remunerativo",
      union: "2 % del bruto",
      health: "3 % del bruto",
      workRisk: expect.stringMatching(/% del bruto, más una suma fija$/) as string,
      socialSecurity: expect.stringMatching(/% de lo remunerativo, menos el descuento de la base$/) as string,
      lifeInsurance: "Por empleado y por mes",
    });
    expect(Object.values(said)).not.toContain("");
  });

  it("RF-RS-16 RF-RS-57: part time, the first year, what was agreed and the amounts the accountant writes", () => {
    const employment = { hours: 24, seniorityFrom: "2025-12-01", startedOn: "2025-12-01" };
    const tasks = { collectsMoney: true, dressesWindows: false, drivesFar: true };
    const values = {
      agreedExtra: inventedValue(100),
      cashShortage: inventedValue(100),
      driving: inventedValue(100),
    };
    const part = { employment, tasks, news: { minutesAboveDay: 60 } };
    const tax = { ...values, incomeTax: inventedValue(100) };
    expect(saidIn({ ...part, agreedKind: "onAccount", values: tax })).toMatchObject({
      basic: "Vendedor B, 24 de 48 horas, escala de diciembre de 2026",
      seniority: "1 % por año × 1 año",
      health: "3 % del bruto de jornada completa",
      aboveDay: "Sueldo ÷ 200 × 1 por hora",
      agreed: "Lo que falta para llegar al sueldo acordado",
      ...{
        cashShortage: "Lo pone el contador",
        driving: "Lo pone el contador",
        incomeTax: "Lo pone el contador",
      },
      drivingAttendance: "Ese importe ÷ 12; hasta una falta",
    });
    expect(saidIn({ agreedKind: "voluntary", values: { agreedExtra: inventedValue(100) } })["agreed"]).toBe(
      "Lo acordado, fijo todos los meses",
    );
  });
});

describe("what is asked of a month", () => {
  it("RF-RS-13: hours over the ones agreed, only part time", () => {
    const whole = [
      "absences",
      "extraMinutes50",
      "extraMinutes100",
      "holidays",
      "holidaysOff",
      "vacationDays",
    ];
    expect(askedNews(receiptOf({ values: insured }))).toEqual(whole);
    const part = receiptOf({ employment: { hours: 24 }, values: insured });
    expect(askedNews(part)).toContain("minutesAboveDay");
  });

  it("RF-RS-04 RF-RS-18: the amounts of their tasks, the income tax when it is due, and one written that has no place any more", () => {
    const none = { amounts: {}, missing: [] };
    const facts = receiptOf({ values: insured });
    expect(askedAmounts(facts, none)).toEqual([]);
    expect(askedAmounts(facts, { ...none, missing: ["incomeTax"] })).toEqual(["incomeTax"]);
    expect(askedAmounts(facts, { ...none, amounts: { driving: 1, incomeTax: 0 } })).toEqual([
      "driving",
      "incomeTax",
    ]);
    const tasks = { collectsMoney: true, dressesWindows: false, drivesFar: false };
    expect(askedAmounts(receiptOf({ tasks, values: insured }), none)).toEqual(["cashShortage"]);
  });
});
