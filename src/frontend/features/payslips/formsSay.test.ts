// RF-GE-14 RF-RS-07 RF-RS-09 RF-RS-11 RF-RS-26 RF-RS-57 RF-RS-60: what each window of Recibos de sueldo says it lacks. Its button acts when there is
// nothing, and only then.
import { describe, expect, it } from "vitest";
import type { SettingId } from "@modules/payslip/shared/settings";
import { settingIds, settings } from "@modules/payslip/shared/settings";
import { besideButton } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { agreedKindProblems } from "./agreedKindProblems";
import { amountProblems } from "./amountProblems";
import { businessOf } from "./businessOf";
import { businessProblems } from "./businessProblems";
import { datumProblems } from "./datumProblems";
import { datumState } from "./datumState";
import { datumTexts } from "./datumTexts";
import type { Draft } from "./datumText";
import { employeeOf } from "./employeeOf";
import { employeeProblems } from "./employeeProblems";
import { leaveProblems } from "./leaveProblems";
import { reasonProblems } from "./reasonProblems";

describe("an employee", () => {
  const whole = {
    ...{ surname: "Ejemplo", firstName: "Ana", taxId: "27000000014", file: "001", email: "" },
    ...{ startedOn: "01/12/2021", businessId: "shop" },
  };

  it.each([
    [{}, null, null],
    [{ taxId: " " }, null, "Falta el CUIL."],
    [{ taxId: "", startedOn: "31/02/2026" }, null, "Falta el CUIL y revisá la fecha de ingreso."],
    [{ surname: "", firstName: "", taxId: "", file: "" }, null, "Faltan 4 datos."],
    [{ surname: "★" }, null, "Revisá el apellido."],
    [{ taxId: "27-0000" }, null, "Revisá el CUIL."],
    [{ taxId: "30-00000001-5" }, null, "Revisá el CUIL."],
    [{ startedOn: "01/12/1021" }, null, "Revisá la fecha de ingreso."],
    [{ email: "ana" }, null, "Revisá el correo."],
    [{}, "2021-12-01", null],
    [{}, "2021-11-30", "Revisá la fecha de ingreso."],
  ])("RF-RS-09: with %j, gone on %s: %s", (change, leftOn, said) => {
    const typed = { ...whole, ...change };
    expect(besideButton(employeeProblems(typed, leftOn))).toBe(said);
    expect(employeeOf(typed, leftOn) === null).toBe(said !== null);
  });

  it("RF-RS-09: under its box, what to do", () => {
    const under = (change: object, leftOn: string | null = null) =>
      employeeProblems({ ...whole, ...change }, leftOn).map(({ id, wrong }) => [id, wrong]);
    expect(under({ taxId: "27-00000001-5" })).toEqual([
      ["employee-tax-id", "Ese CUIL no existe: revisá los números."],
    ]);
    expect(under({ startedOn: "ayer" })).toEqual([
      ["employee-start", "Esa fecha no se entiende: escribila 12/12/2026."],
    ]);
    expect(under({}, "2020-01-01")).toEqual([
      ["employee-start", "Revisá el día: es después del último que trabajó."],
    ]);
  });

  it.each([
    ["", "Falta la fecha."],
    ["31/02/2026", "Revisá la fecha."],
    ["30/11/2021", "Revisá la fecha."],
    [" 01/12/2021 ", null],
    ["01122021", null],
  ])("RF-RS-11: the last day they worked, «%s»: %s", (typed, said) => {
    expect(besideButton(leaveProblems(typed, "2021-12-01"))).toBe(said);
  });
});

it.each([
  [{}, null],
  [{ tradeName: "", paymentPlace: "" }, null],
  [{ legalName: "", taxId: "" }, "Faltan la razón social y el CUIT."],
  [{ taxId: "30-00000001-6" }, "Revisá el CUIT."],
  [{ firstMonth: "13/2026" }, "Revisá el primer mes."],
  [{ firstMonth: "102026" }, null],
  [{ tradeName: "★" }, "Revisá el nombre de fantasía."],
])("RF-RS-07: a business with %j: %s", (change, said) => {
  const typed = {
    ...{ legalName: "Comercio de Prueba S.R.L.", tradeName: "El Tornillo", taxId: "30000000015" },
    ...{ address: "Calle 1", paymentPlace: "Acá", firstMonth: "10/2026", ...change },
  };
  expect(besideButton(businessProblems(typed))).toBe(said);
  expect(businessOf(typed) === null).toBe(said !== null);
});

describe("a datum the accountant fills in (RF-RS-60)", () => {
  const said = (setting: SettingId, draft: Draft): string | null =>
    besideButton(datumProblems(setting, datumTexts[setting].fields, draft));

  it.each<[SettingId, Draft, string | null]>([
    ["workRisk", {}, "Faltan «Porcentaje» y «Importe por empleado»."],
    ["workRisk", { rate: "tres", cents: "1.765" }, "Revisá «Porcentaje»."],
    ["workRisk", { rate: "101", cents: "1.765" }, "Revisá «Porcentaje»."],
    ["workRisk", { rate: "3", cents: "1.765" }, null],
    ["collectsMoney", {}, "Falta elegir Sí o No."],
    ["contributions", {}, "Primero contestá «Certificado MiPyME»."],
    [
      "contributions",
      { hasCertificate: "true", contributionCut: "x" },
      "Faltan «Jubilación», «PAMI» y «Fondo de Asistencia Laboral», y revisá «Lo que se descuenta de la base».",
    ],
    ["agreedPay", {}, "Faltan elegir «Qué se acordó» y «Importe por mes»."],
    ["agreedPay", { as: "none" }, null],
    ["hours", { hours: "50", fullWeek: "48" }, "Revisá «Cuántas trabaja»."],
    ["bases", { least: "2", greatest: "1" }, "Revisá «Base mínima»."],
    ["certificate", { "": "true", until: "" }, null],
    ["certificate", { "": "true", until: "2027" }, "Revisá «Hasta qué mes»."],
    ["depositBank", { "": "★" }, "Revisá «Banco»."],
    ["healthInsurer", {}, null],
  ])("%s with %j: %s", (setting, draft, text) => {
    expect(said(setting, draft)).toBe(text);
  });

  it("RF-RS-61: what may be left empty is not missing, and what is missing may not be left empty", () => {
    for (const setting of settingIds) {
      const { fields } = datumTexts[setting];
      const mayBeEmpty = fields.length > 0 && fields.every(({ isOptional }) => isOptional === true);
      expect([setting, settings[setting].isOptional]).toEqual([setting, mayBeEmpty]);
    }
  });

  it("RF-RS-61: empty, an optional one says what the receipt will say and asks for nothing", () => {
    const view = { content: null, from: null, until: null, source: "", version: null };
    const stateOf = (setting: SettingId, state: "missing" | "proposed" | "confirmed") =>
      datumState({ ...view, setting, state });
    expect(stateOf("healthInsurer", "missing")).toEqual({ isOpen: false, isEmpty: true, button: "Agregar" });
    expect(stateOf("depositBank", "missing")).toEqual({ isOpen: true, isEmpty: true, button: "Completar" });
    expect(stateOf("category", "proposed")).toEqual({ isOpen: true, isEmpty: false, button: "Actualizar" });
    expect(datumTexts.healthInsurer.empty).toContain("el recibo dice solo «Obra social»");
  });
});

it("RF-RS-57: the pay over the agreement: picked, and with its amount known", () => {
  const worked = { lacking: [], extra: 100, pay: null };
  const said = (...asked: Parameters<typeof agreedKindProblems>) =>
    besideButton(agreedKindProblems(...asked));
  expect(said(null, undefined)).toBe("Falta elegir una de las dos.");
  expect([said("onAccount", undefined), said("voluntary", worked)]).toEqual([null, null]);
  expect(said("voluntary", undefined)).toBe("Se está calculando el importe.");
  expect(said("voluntary", { ...worked, lacking: ["category"] })).toBe(
    "Primero hay que confirmar lo que dice arriba.",
  );
});

it("RF-RS-04 RF-RS-26 RF-RS-31: an amount and a reason", () => {
  const amounts = ["", "1765.50", "1.765,50"].map((typed) => besideButton(amountProblems("a", typed)));
  expect(amounts).toEqual(["Falta el importe.", "Revisá el importe.", null]);
  const reasons = [" ", "★", "Mal la fecha"].map((typed) => besideButton(reasonProblems("a", typed)));
  expect(reasons).toEqual(["Falta el motivo.", "Revisá el motivo.", null]);
});
