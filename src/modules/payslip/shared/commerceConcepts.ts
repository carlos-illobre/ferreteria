// RF-RS-14: what a shop worker is paid in an ordinary month (CCT 130/75; docs/analisis/recibos-de-sueldo.md §3), in the
// order the receipt writes it. Where law and agreement leave room, the accountant says how it is counted (RF-RS-60).
import type { Concept, DatedValue, Values } from "./monthTypes";
import { type Category, fixedSum, scaleSource } from "./commerceScale";

export interface CountingChoices {
  // An absence also lowers the sum that pays no contributions.
  absenceLowersFixedSum: boolean;
  // The attendance pay is also worked out on the extra time and the holidays worked.
  attendanceCountsExtras: boolean;
  // And on what was agreed above the scale.
  attendanceCountsAgreed: boolean;
}

// What the pay agreed above the scale is: it goes down when the scale goes up, or it stays (RF-RS-57).
export type AgreedKind = "onAccount" | "voluntary";

// What comes proposed, to be confirmed.
export const proposedChoices: CountingChoices = {
  absenceLowersFixedSum: true,
  attendanceCountsExtras: true,
  attendanceCountsAgreed: true,
};

const agreedNames: Record<AgreedKind, string> = {
  onAccount: "A cuenta de futuros aumentos",
  voluntary: "Adicional voluntario",
};
const agreedConcept = (kind: AgreedKind): Concept => ({
  ...{ id: "agreed", kind: "taxable", name: agreedNames[kind], base: [] },
  form: { type: "monthly", value: "agreedExtra" },
});

const extras = ["extra50", "extra100", "holiday"];

const day = { type: "units", units: "absences", part: 1, whole: 1 } as const;
const minute = { type: "units", divisor: "hoursInMonth", isFullTime: true } as const;

const scalePay: readonly Concept[] = [
  {
    id: "basic",
    kind: "taxable",
    name: "Sueldo básico",
    form: { type: "monthly", value: "basic" },
    base: [],
  },
  {
    ...{ id: "seniority", kind: "taxable", name: "Antigüedad", base: ["basic"] },
    form: { type: "years", rate: "yearRate" },
  },
];

// What the month added or took, on the pay of an hour or a day of a usual month. The agreed pay, if any, is part of it.
const newsPay = (agreed: readonly string[]): Concept[] => {
  const base = ["basic", "seniority", ...agreed, "fixedSum", "fixedSeniority"];
  return [
    {
      ...{ id: "absence", kind: "taxable", name: "Falta sin justificar" },
      base: ["basic", "seniority", ...agreed],
      ...{ form: { ...day, divisor: "daysForAbsence" }, isLess: true },
    },
    {
      ...{ id: "extra50", kind: "taxable", name: "Horas extra al 50 %", base },
      form: { ...minute, units: "extraMinutes50", part: 3, whole: 120 },
    },
    {
      ...{ id: "extra100", kind: "taxable", name: "Horas extra al 100 %", base },
      form: { ...minute, units: "extraMinutes100", part: 2, whole: 60 },
    },
    {
      ...{ id: "holiday", kind: "taxable", name: "Feriado trabajado", base },
      form: { type: "units", units: "holidays", part: 1, whole: 1, divisor: "daysForHoliday" },
    },
  ];
};

const attendance = (choices: CountingChoices, agreed: readonly string[]): Concept => ({
  ...{ id: "attendance", kind: "taxable", name: "Asistencia y puntualidad" },
  ...{ form: { type: "part", whole: 12 }, absencesAllowed: 1 },
  base: [
    ...["basic", "seniority", "absence"],
    ...(choices.attendanceCountsAgreed ? agreed : []),
    ...(choices.attendanceCountsExtras ? extras : []),
  ],
});

const fixedAbsence: Concept = {
  ...{ id: "fixedAbsence", kind: "nonTaxable", name: "Falta, no remunerativo" },
  ...{ base: ["fixedSum", "fixedSeniority"], form: { ...day, divisor: "daysForAbsence" }, isLess: true },
};

const nonTaxable = (choices: CountingChoices): Concept[] => [
  {
    ...{ id: "fixedSum", kind: "nonTaxable", name: "No remunerativo, acuerdo 2026", base: [] },
    form: { type: "monthly", value: "fixedSum" },
  },
  {
    ...{ id: "fixedSeniority", kind: "nonTaxable", name: "Antigüedad, no remunerativo" },
    ...{ base: ["fixedSum"], form: { type: "years", rate: "yearRate" } },
  },
  ...(choices.absenceLowersFixedSum ? [fixedAbsence] : []),
  {
    ...{ id: "fixedAttendance", kind: "nonTaxable", name: "Asistencia, no remunerativo" },
    ...{ form: { type: "part", whole: 12 }, absencesAllowed: 1 },
    base: ["fixedSum", "fixedSeniority", ...(choices.absenceLowersFixedSum ? ["fixedAbsence"] : [])],
  },
];

// With a kind, it also pays what was agreed above the scale (the value «agreedExtra»).
export const paidConcepts = (
  choices: CountingChoices = proposedChoices,
  agreedKind: AgreedKind | null = null,
): Concept[] => {
  const agreed = agreedKind ? [agreedConcept(agreedKind)] : [];
  const agreedIds = agreed.map(({ id }) => id);
  return [
    ...[...scalePay, ...agreed, ...newsPay(agreedIds)],
    ...[attendance(choices, agreedIds), ...nonTaxable(choices)],
  ];
};

// Read in force in December 2026: no earlier month is worked out with them, and none has an end written.
const inForce = (value: number, source: string): DatedValue[] => [
  { from: "2026-12", until: null, value, source },
];
const law = "https://www.argentina.gob.ar/normativa/nacional/ley-20744-25552/actualizacion";
const custom = "Uso habitual, no lo fija una norma: lo confirma el contador";

export const paidValues = ({ basic }: Category): Values => ({
  ...{ basic, fixedSum },
  // 1 % a year, over both sums (the circular's note on each table).
  yearRate: inForce(100, scaleSource),
  // LCT arts. 155 and 169: a day's pay is a twenty-fifth of the month's.
  daysForHoliday: inForce(25, law),
  daysForAbsence: inForce(30, custom),
  hoursInMonth: inForce(200, custom),
});
