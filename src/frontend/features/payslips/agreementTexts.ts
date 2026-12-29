// RF-RS-20 RF-RS-22 RF-RS-60: what the accountant fills in for everybody: the law's rates, the bases and the pay scale.
import type { Contents } from "@modules/payslip/shared/settings";
import type { DatumText } from "./datumText";
import { sayers } from "./sayers";

const { money, percent } = sayers;

const sayLaw: DatumText["say"] = ({ content }) => {
  const { pensionRate, pamiRate, healthRate } = content as Contents["law"];
  return `Jubilación ${percent(pensionRate)}, PAMI ${percent(pamiRate)}, obra social ${percent(healthRate)}`;
};
const sayBases: DatumText["say"] = ({ content }) => {
  const { least, greatest } = content as Contents["bases"];
  return `De ${money(least)} a ${money(greatest)}`;
};

export const agreementTexts = {
  law: {
    ...{ name: "Aportes y valores de ley", why: "Se descuentan del sueldo todos los meses.", say: sayLaw },
    fields: [
      { key: "pensionRate", label: "Jubilación", kind: "percent" },
      { key: "pamiRate", label: "PAMI", kind: "percent" },
      { key: "healthRate", label: "Obra social", kind: "percent" },
      { key: "employerHealthRate", label: "Obra social, lo que paga el comercio", kind: "percent" },
      { key: "yearRate", label: "Antigüedad, por año", kind: "percent" },
      { key: "daysForHoliday", label: "Feriado trabajado: sueldo dividido", kind: "count" },
    ],
  },
  bases: {
    ...{ name: "Base mínima y tope de jubilación", say: sayBases },
    why: "Cambian todos los meses. Se piden solo si el sueldo está cerca.",
    fields: [
      { key: "least", label: "Base mínima", kind: "money" },
      { key: "greatest", label: "Tope", kind: "money" },
    ],
  },
  scale: {
    ...{ name: "Escala", why: "De ahí salen los básicos del convenio.", fields: [] },
    say: ({ content }) => (content as { name: string }).name,
  },
} satisfies Record<string, DatumText>;
