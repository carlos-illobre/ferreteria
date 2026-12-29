// RF-RS-08 RF-RS-60: what the accountant fills in of each business, but the ways of counting (choiceTexts.ts).
import { countText } from "@modules/es-ar/shared/countText";
import type { Contents } from "@modules/payslip/shared/settings";
import type { DatumText, FieldKind, Said } from "./datumText";
import { monthText } from "./monthText";
import { sayers } from "./sayers";

const { money, percent, perEmployee } = sayers;
const as = <T>({ content }: Said): T => content as T;

const sayContributions = (said: Said): string => {
  const { socialSecurityRate, employerPamiRate, laborFundRate, contributionCut } =
    as<Contents["contributions"]>(said);
  const total = socialSecurityRate + employerPamiRate + laborFundRate;
  return `${percent(total)}, menos ${money(contributionCut)} de la base`;
};
const sayCertificate = ({ content, until }: Said): string => {
  if (!content) return "No tiene";
  return until === null ? "Vigente" : `Vigente hasta ${monthText(until)}`;
};
const sayRisk = (said: Said): string => {
  const { rate, cents } = as<Contents["workRisk"]>(said);
  return `${percent(rate)} más ${money(cents)} por empleado`;
};

const cost = "Es parte de lo que le cuesta cada empleado al comercio.";
// A datum that is a single number.
const single = ([label, kind]: readonly [string, FieldKind], text: Omit<DatumText, "fields">): DatumText => ({
  ...text,
  fields: [{ key: "", label, kind }],
});
const insurance = (name: string): DatumText =>
  single(["Por empleado y por mes", "money"], { name, why: cost, say: perEmployee });
const divisor = (name: string, whole: string, why: string): DatumText =>
  single([`${whole} dividido`, "count"], { name, why, say: (said) => `${whole} ÷ ${as<number>(said)}` });

export const businessTexts = {
  contributions: {
    ...{ name: "Contribuciones patronales", why: cost, say: sayContributions },
    fields: [
      { key: "hasCertificate", label: "Certificado MiPyME", kind: "yesNo", isKept: true },
      { key: "socialSecurityRate", label: "Jubilación", kind: "percent" },
      { key: "employerPamiRate", label: "PAMI", kind: "percent" },
      { key: "laborFundRate", label: "Fondo de Asistencia Laboral", kind: "percent" },
      { key: "contributionCut", label: "Lo que se descuenta de la base", kind: "money" },
    ],
  },
  certificate: {
    ...{ name: "Certificado MiPyME", why: "Decide las contribuciones patronales.", say: sayCertificate },
    fields: [
      { key: "", label: "Tiene el certificado vigente", kind: "yesNo" },
      {
        ...{ key: "until", label: "Hasta qué mes", kind: "month", isOptional: true },
        isAsked: (draft) => draft[""] === "true",
      },
    ],
  },
  depositBank: single(["Banco", "text"], {
    ...{ name: "Banco de los aportes", why: "El recibo dice en qué banco se hizo el último depósito." },
    say: (said) => as<string>(said),
  }),
  payroll: single(["Personas", "count"], {
    ...{
      name: "Cuántas personas emplea",
      why: "Con hasta 25, el comercio paga menos contribuciones. Si entra o se va alguien, se confirma de nuevo.",
    },
    say: (said) => countText(as<number>(said), "persona"),
  }),
  workRisk: {
    ...{ name: "ART", why: "Sin eso no se sabe cuánto paga el comercio.", say: sayRisk },
    fields: [
      { key: "rate", label: "Porcentaje", kind: "percent" },
      { key: "cents", label: "Importe por empleado", kind: "money" },
    ],
  },
  lifeInsurance: insurance("Seguro de vida obligatorio"),
  agreementHealth: insurance("OSECAC"),
  trainingRate: single(["Del básico más bajo", "percent"], {
    ...{ name: "INACAP", why: cost, say: (said) => `${percent(as<number>(said))} del básico más bajo` },
  }),
  retirementRate: single(["De lo remunerativo", "percent"], {
    ...{ name: "La Estrella", why: cost, say: (said) => `${percent(as<number>(said))} de lo remunerativo` },
  }),
  agreementLife: insurance("Seguro del convenio"),
  incomeTaxFrom: single(["Sueldo bruto", "money"], {
    ...{ name: "Desde qué sueldo se mira Ganancias", why: "Desde ahí, el contador pone el importe." },
    say: (said) => `${money(as<number>(said))} en bruto`,
  }),
  hoursInMonth: divisor("Hora extra", "Sueldo", "Decide cuánto vale una hora."),
  daysForAbsence: divisor("Falta sin justificar", "Básico", "Decide cuánto se descuenta por día."),
} satisfies Record<string, DatumText>;
