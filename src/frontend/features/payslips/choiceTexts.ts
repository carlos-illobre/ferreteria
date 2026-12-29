// RF-RS-60: the ways of counting the law and the agreement leave open: each one a question with its two answers.
import type { CountingChoices } from "@modules/payslip/shared/commerceChoices";
import type { DatumText } from "./datumText";
import { sayers } from "./sayers";

const why = "El convenio no lo aclara: lo decide el contador.";

const yesNo = (name: string, because = why): DatumText => ({
  ...{ name, why: because, fields: [{ key: "", label: name, kind: "yesNo" }], say: sayers.yesNo },
});
const either = (name: string, answers: Readonly<Record<string, string>>): DatumText => {
  const options = Object.entries(answers).map(([value, label]) => ({ value, label }));
  const say: DatumText["say"] = ({ content }) => String(answers[String(content)]);
  return { name, why, fields: [{ key: "", label: name, kind: "pick", options }], say };
};

const texts: Record<keyof CountingChoices, DatumText> = {
  extrasOnFixedSum: either("Horas extra sobre lo no remunerativo", {
    nonTaxable: "En un renglón aparte, no remunerativo",
    taxable: "Sumadas a lo remunerativo",
  }),
  absenceLowersFixedSum: yesNo("Una falta baja también lo no remunerativo"),
  attendanceCountsExtras: yesNo("La asistencia cuenta las horas extra y los feriados"),
  attendanceCountsAgreed: yesNo("La asistencia cuenta lo que cobra de más"),
  attendanceCountsCash: yesNo("La asistencia cuenta el faltante de caja"),
  isTaskPayOnTop: yesNo("El faltante de caja y los kilómetros van aparte del sueldo acordado"),
  holidayOff: either("Feriado que no se trabaja", {
    difference: "Se descuenta un día ÷ 30 y se paga uno ÷ 25",
    nothing: "No cambia el sueldo",
  }),
  hasSurchargeAboveDay: yesNo("Media jornada: las horas de más llevan recargo"),
  isSeniorityAbsorbed: yesNo("Lo que es a cuenta absorbe los años nuevos de antigüedad"),
  partialMonth: either("Mes incompleto", {
    thirty: "Los días sobre 30",
    calendar: "Los días del calendario",
  }),
  isCapByDays: yesNo("En un mes incompleto, el tope va en proporción"),
  isBonusApart: yesNo(
    "El aguinaldo tiene sus propios topes: la mitad de los del mes",
    "Decide sobre cuánto se calculan sus aportes y contribuciones.",
  ),
  absenceLowersCut: yesNo("Una falta baja lo que se descuenta de la base"),
  agreementHealthGroup: either("Dónde va OSECAC en el gráfico", {
    health: "Obra social",
    union: "Sindicato",
  }),
};

export const choiceTexts = Object.fromEntries(
  Object.entries(texts).map(([id, text]) => [`choice.${id}`, text]),
) as Record<`choice.${keyof CountingChoices}`, DatumText>;
