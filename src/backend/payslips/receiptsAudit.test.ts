// What Actividad keeps of the receipts (RF-RS-48, RF-AU-14, ADR-0061 §7): who did what and of which month, never an amount, a CUIL, a
// name nor a reason.
import { expect, it, vi } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { type Payroll, postTo, readFrom, settledApp } from "./payslipsFixtures";

vi.mock("@modules/payslip/server/renderPayslip", () => import("@modules/payslip/server/undrawnFixtures"));

const month = "diciembre de 2026";
const news = {
  ...{
    absences: 0,
    extraMinutes50: 120,
    extraMinutes100: 0,
    minutesAboveDay: 0,
    holidays: 0,
    holidaysOff: 0,
    vacationDays: 0,
  },
};
const correction = { line: "basic", written: { cents: 123_456_789, reason: "Motivo secreto" } };
const payment = { paidOn: "2026-12-11", lastDeposit: { on: "2026-12-10", month: "2026-11" } };
const steps: [string, object, string][] = [
  ["news", { news }, `Preparó un recibo de ${month}`],
  ["review", {}, `Preparó un recibo de ${month}`],
  ["correct", { correction }, `Corrigió un recibo de ${month}`],
  [
    "amounts",
    { amounts: { bonus: 0, incomeTax: 7_654_321 } },
    `Completó un importe de un recibo de ${month}`,
  ],
  ["approve", {}, `Aprobó un recibo de ${month}`],
  ["issue", { payment }, `Emitió el recibo N.º 1 de ${month}`],
  ["sign", { signedOn: "2026-12-16" }, `Marcó firmado el recibo N.º 1 de ${month}`],
  ["sign", { signedOn: null }, `Sacó la marca de firmado: el recibo N.º 1 de ${month}`],
  ["void", { reason: "Motivo secreto" }, `Anuló el recibo N.º 1 de ${month}`],
];

const lastOf = async ({ app }: Payroll): Promise<Awaited<ReturnType<typeof entriesOf>>[number]> =>
  (await entriesOf(app.db)).at(-1) as never;

it("RF-RS-48: each step, with the employee's number and the month, and nothing of what is private", async () => {
  const payroll = await settledApp();
  await postTo(payroll, "receipts/make", { month: "2026-12" });
  expect(phraseOf(await lastOf(payroll))).toBe(`Hizo los recibos de ${month}`);
  const { receipts } = (await readFrom(payroll, "receipts")) as { receipts: [{ id: string }] };
  const [{ id }] = receipts;
  for (const [at, [what, body, said]] of steps.entries()) {
    expect((await postTo(payroll, `receipt/${what}`, { id, seen: at + 1, ...body })).status).toBe(200);
    const entry = await lastOf(payroll);
    expect(phraseOf(entry)).toBe(said);
    expect(entry.targets).toContainEqual({ kind: "employee", id: payroll.employeeId, name: null });
    expect(JSON.stringify(entry)).not.toMatch(/123456789|7654321|Motivo|Ejemplo|00000001-|"extraMinutes50/);
  }
});

it("RF-RS-48: a draft and an employee that go away; refused, without its month", async () => {
  const payroll = await settledApp();
  await postTo(payroll, "receipts/make", { month: "2026-12" });
  const { receipts } = (await readFrom(payroll, "receipts")) as { receipts: [{ id: string }] };
  const [{ id }] = receipts;
  await postTo(payroll, "receipt/issue", { id, seen: 1, payment });
  expect(phraseOf(await lastOf(payroll))).toBe("Emitió un recibo de sueldo");
  await postTo(payroll, "receipt/delete", { id, seen: 1 });
  expect(phraseOf(await lastOf(payroll))).toBe(`Borró un borrador de recibo de ${month}`);
  await postTo(payroll, "employee/delete", { id: payroll.employeeId, seen: 1 });
  expect(phraseOf(await lastOf(payroll))).toBe("Borró un empleado sin recibos");
});
