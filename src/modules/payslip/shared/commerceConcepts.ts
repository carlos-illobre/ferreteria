// RF-RS-14: what a shop worker is paid in an ordinary month (CCT 130/75; docs/analisis/recibos-de-sueldo.md §3), in the
// order the receipt writes it.
import type { CountingChoices } from "./commerceChoices";
import { type Category, fixedSums, scaleSource } from "./commerceScale";
import { type SpecialTasks, taskConcepts, taskValues } from "./commerceTasks";
import type { Concept, DatedValue, LineKindPaid, MonthNews, Values } from "./monthTypes";

// What the pay agreed above the scale is: it goes down when the scale goes up, or it stays (RF-RS-57).
export type AgreedKind = "onAccount" | "voluntary";

export interface PaidOptions {
  category: Category;
  tasks: SpecialTasks;
  // Nothing is taken for granted: without them it does not compile.
  choices: CountingChoices;
  // With one, it also pays what was agreed above the scale (the value «agreedExtra»).
  agreedKind: AgreedKind | null;
}

const agreedNames: Record<AgreedKind, string> = {
  onAccount: "A cuenta de futuros aumentos",
  voluntary: "Adicional voluntario",
};
const agreedConcepts = (kind: AgreedKind | null): Concept[] =>
  kind
    ? [
        {
          ...{ id: "agreed", kind: "taxable", name: agreedNames[kind], base: [], isAboveScale: true },
          form: { type: "monthly", value: "agreedExtra" },
        },
      ]
    : [];

type Paid = LineKindPaid;

// A sum of the month with its years: the basic pay, or one of the agreement's.
const withYears = (kind: Paid, id: string, [name, yearsName]: readonly [string, string]): Concept[] => [
  { id, kind, name, form: { type: "monthly", value: id }, base: [] },
  {
    ...{ id: yearsIdOf(id), kind, name: yearsName, base: [id] },
    form: { type: "years", rate: "yearRate" },
  },
];
const yearsIdOf = (id: string): string => (id === "basic" ? "seniority" : `${id}Seniority`);

const attendance = (kind: Paid, id: string, [name, base]: readonly [string, readonly string[]]): Concept => ({
  ...{ id, kind, name, base, form: { type: "part", whole: 12 }, absencesAllowed: 1 },
});

// The two sums of the agreement of 26/03/2026, clause 3, each with its own lines and the names it orders.
const sumNames = {
  raise: "Incremento No Remunerativo - Acuerdo Abril 2026",
  recovery: "Recomposición No Remunerativo - Acuerdo Abril 2026",
} as const;
const sumConcepts = (id: keyof typeof sumNames): Concept[] => {
  const name = sumNames[id];
  return [
    ...withYears("nonTaxable", id, [name, `Antigüedad - ${name}`]),
    attendance("nonTaxable", `${id}Attendance`, [`Presentismo - ${name}`, [id, yearsIdOf(id)]]),
  ];
};

interface Happened {
  id: string;
  name: string;
  units: keyof MonthNews;
  // Of a day's or an hour's pay.
  part: number;
  whole: number;
  divisor: string;
  isFullTime?: true;
  isLess?: true;
}

const hour = { divisor: "hoursInMonth", isFullTime: true } as const;
const one = { part: 1, whole: 1 } as const;
const absence: Happened = {
  ...{ id: "absence", name: "Falta sin justificar", units: "absences", ...one },
  ...{ divisor: "daysForAbsence", isLess: true },
};
const holidayOff: readonly Happened[] = [
  {
    ...{ id: "holidayOff", name: "Feriado no trabajado, día común", units: "holidaysOff", ...one },
    ...{ divisor: "daysForAbsence", isLess: true },
  },
  {
    ...{ id: "holidayOffPaid", name: "Feriado no trabajado", units: "holidaysOff", ...one },
    divisor: "daysForHoliday",
  },
];
const extrasOf = ({ hasSurchargeAboveDay }: CountingChoices): Happened[] => [
  { id: "holiday", name: "Feriado trabajado", units: "holidays", ...one, divisor: "daysForHoliday" },
  { id: "extra50", name: "Horas extra al 50 %", units: "extraMinutes50", part: 3, whole: 120, ...hour },
  { id: "extra100", name: "Horas extra al 100 %", units: "extraMinutes100", part: 2, whole: 60, ...hour },
  {
    ...{ id: "aboveDay", name: "Horas por encima de la jornada pactada", units: "minutesAboveDay", ...hour },
    ...(hasSurchargeAboveDay ? { part: 3, whole: 120 } : { part: 1, whole: 60 }),
  },
];

const happenedConcept =
  (kind: Paid, base: readonly string[]) =>
  ({ id, name, isLess, ...form }: Happened): Concept => ({
    ...{ kind, base, form: { type: "units", ...form }, ...(id === "absence" ? {} : { isAboveScale: true }) },
    ...(kind === "taxable" ? { id, name } : { id: `${id}Fixed`, name: `${name}, no remunerativo` }),
    ...(isLess ? { isLess } : {}),
  });

const idsOf = (concepts: readonly Concept[]): string[] => concepts.map(({ id }) => id);

// What the month took and added, on the pay of a usual one: its taxable part, and the sums that pay nothing.
const newsConcepts = (
  choices: CountingChoices,
  usual: readonly string[],
  sums: readonly string[],
): Record<Paid, Concept[]> => {
  // What a day at home takes always has its attendance; what a day more adds, if the accountant says so.
  const counted = (ids: readonly string[]): string[] =>
    ids.filter((id) => choices.attendanceCountsExtras || !/attendance/i.test(id));
  const extras = extrasOf(choices);
  const taken = [absence, ...(choices.holidayOff === "difference" ? holidayOff : [])];
  const less = (choices.absenceLowersFixedSum ? [absence] : []).map(happenedConcept("nonTaxable", sums));
  const isApart = choices.extrasOnFixedSum === "nonTaxable";
  return {
    taxable: [
      ...taken.map(happenedConcept("taxable", usual)),
      ...extras.map(happenedConcept("taxable", counted([...usual, ...(isApart ? [] : sums)]))),
    ],
    nonTaxable: [...less, ...(isApart ? extras : []).map(happenedConcept("nonTaxable", counted(sums)))],
  };
};

export const paidConcepts = (options: PaidOptions): Concept[] => {
  const { category, tasks, agreedKind, choices } = options;
  const special = taskConcepts(category, tasks, choices);
  const agreed = agreedConcepts(agreedKind);
  // Only what is paid the same every month is in the pay of an hour or a day: the kilometres already make up for the extra
  // hours (art. 36).
  const [monthly, others] = [
    special.filter(({ isAboveScale }) => !isAboveScale),
    special.filter(({ isAboveScale }) => isAboveScale),
  ];
  const month = [...withYears("taxable", "basic", ["Sueldo básico", "Antigüedad"]), ...monthly];
  const attended = idsOf([...month, ...(choices.attendanceCountsAgreed ? agreed : [])]);
  const sums = [...sumConcepts("raise"), ...sumConcepts("recovery")];
  const usual = [...idsOf([...month, ...agreed]), "attendance"];
  const news = newsConcepts(choices, usual, idsOf(sums));
  return [
    ...[...month, ...agreed, attendance("taxable", "attendance", ["Asistencia y puntualidad", attended])],
    ...[...news.taxable, ...others.filter(({ kind }) => kind === "taxable")],
    ...[...sums, ...news.nonTaxable, ...others.filter(({ kind }) => kind === "nonTaxable")],
  ];
};

// Read in force in December 2026: no earlier month is worked out with them, and none has an end written.
const inForce = (value: number, source: string): DatedValue[] => [
  { from: "2026-12", until: null, value, source },
];
const law = "https://www.argentina.gob.ar/normativa/nacional/ley-20744-25552/actualizacion";
const custom = "Uso habitual, no lo fija una norma: lo confirma el contador";

export const paidValues = ({ basic }: Category): Values => ({
  ...{ basic, ...fixedSums, ...taskValues },
  // 1 % a year, over both sums (the circular's note on each table).
  yearRate: inForce(100, scaleSource),
  // LCT arts. 155 and 169: a day's pay is a twenty-fifth of the month's.
  daysForHoliday: inForce(25, law),
  daysForAbsence: inForce(30, custom),
  hoursInMonth: inForce(200, custom),
});
