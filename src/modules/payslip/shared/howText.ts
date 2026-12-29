// RF-RS-16: where a line's amount comes from, in words: «1 % por año × 5 años», «Sueldo ÷ 200 × 1,5 por hora». Its base and its
// «Unidad» go in their own columns.
import { writtenAmounts } from "./factProblems";
import { fullYears } from "./fullYears";
import { monthName } from "./monthName";
import type { Concept, Form, MonthFacts, WorkedLine } from "./monthTypes";
import { valueAt } from "./valueAt";

export interface Explained {
  facts: MonthFacts;
  line: WorkedLine;
  // The category's name.
  category: string;
}

const comma = (amount: number): string => String(Math.round(amount * 100) / 100).replace(".", ",");
const scaleOf = ({ month }: MonthFacts): string => `escala de ${monthName(month)} de ${month.slice(0, 4)}`;

const own: Readonly<Record<string, (explained: Explained) => string>> = {
  basic: ({ facts, category }) => {
    const { hours, fullWeek } = facts.employment;
    const time = hours < fullWeek ? `, ${comma(hours)} de ${comma(fullWeek)} horas` : "";
    return `${category}${time}, ${scaleOf(facts)}`;
  },
  attendance: () => "Lo remunerativo ÷ 12; hasta una falta",
  raiseAttendance: () => "Esa suma y su antigüedad ÷ 12; hasta una falta",
  recoveryAttendance: () => "Esa suma y su antigüedad ÷ 12; hasta una falta",
  ...Object.fromEntries([...writtenAmounts, "incomeTax"].map((id) => [id, () => "Lo pone el contador"])),
};
const agreed: Readonly<Record<string, string>> = {
  "A cuenta de futuros aumentos": "Lo que falta para llegar al sueldo acordado",
  "Adicional voluntario": "Lo acordado, fijo todos los meses",
};

type Words = {
  [T in Form["type"]]: (
    form: Extract<Form, { type: T }>,
    explained: Explained & { concept: Concept },
  ) => string;
};

// What a percentage is taken of. Part time, the health insurance goes by a full week's pay (LCT art. 92 ter).
const takenOf = ({ base }: Concept, { concepts, employment }: MonthFacts, isFullTime: boolean): string => {
  const isOnGross = concepts.some(({ id, kind }) => kind === "nonTaxable" && base.includes(id));
  if (!isOnGross) return "de lo remunerativo";
  return isFullTime && employment.hours < employment.fullWeek ? "del bruto de jornada completa" : "del bruto";
};

const words: Words = {
  monthly: (_, { concept, facts }) => agreed[concept.name] ?? `Suma de la ${scaleOf(facts)}`,
  flat: () => "Por empleado y por mes",
  percent: ({ rules, plus }, { concept, facts, line }) => {
    const cut = rules?.cut ? ", menos el descuento de la base" : "";
    const more = plus ? ", más una suma fija" : "";
    const of = takenOf(concept, facts, rules?.isLeastFullTime === true);
    return `${comma(line.part / 100)} % ${of}${cut}${more}`;
  },
  years: ({ rate }, { facts, concept }) => {
    const years = fullYears(facts.employment.seniorityFrom, facts.month);
    const each = comma(Number(valueAt(facts.values[rate], facts.month)?.value) / 100);
    if (concept.kind === "nonTaxable") return `${each} % por año sobre esa suma`;
    return `${each} % por año × ${years === 1 ? "1 año" : `${years} años`}`;
  },
  units: ({ units, part, whole, divisor }, { concept, facts }) => {
    const paid = concept.kind === "nonTaxable" ? "Lo no remunerativo" : "Sueldo";
    const by = `${paid} ÷ ${valueAt(facts.values[divisor], facts.month)?.value}`;
    return /[mM]inutes/.test(units) ? `${by} × ${comma((part * 60) / whole)} por hora` : `${by} por día`;
  },
  part: ({ whole }) => `Ese importe ÷ ${whole}; hasta una falta`,
};
const wordsFor = <T extends Form["type"]>(
  form: Extract<Form, { type: T }>,
  explained: Explained & { concept: Concept },
): string => (words[form.type as T] as Words[T])(form, explained);

// A line of the sums has its concept; the income tax, that waits for its amount, says its own.
export const howText = (explained: Explained): string => {
  const { facts, line } = explained;
  const concept = facts.concepts.find(({ id }) => id === line.id) as Concept;
  return own[line.id]?.(explained) ?? wordsFor(concept.form, { ...explained, concept });
};
