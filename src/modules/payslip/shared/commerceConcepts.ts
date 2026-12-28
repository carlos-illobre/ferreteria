// RF-RS-14: what a shop worker is paid in an ordinary month (CCT 130/75; docs/analisis/recibos-de-sueldo.md §3), in the
// order the receipt writes it. Where law and agreement leave room, the accountant says how it is counted (RF-RS-60).
import type { Concept, DatedValue, Values } from "./monthTypes";
import { type Category, fixedSum, scaleSource } from "./commerceScale";

export interface CountingChoices {
  // An absence also lowers the sum that pays no contributions.
  absenceLowersFixedSum: boolean;
  // The attendance pay is also worked out on the extra time and the holidays worked.
  attendanceCountsExtras: boolean;
}

// What comes proposed, to be confirmed.
export const proposedChoices: CountingChoices = {
  absenceLowersFixedSum: true,
  attendanceCountsExtras: true,
};

// The pay of an hour or a day of a usual month, whatever was missed or added in this one.
const usualPay = ["basic", "seniority", "fixedSum", "fixedSeniority"];
const extras = ["extra50", "extra100", "holiday"];

const day = { type: "units", units: "absences", part: 1, whole: 1, measure: "month" } as const;
const minute = { type: "units", divisor: "hoursInMonth", measure: "fullTime" } as const;

const taxable: readonly Concept[] = [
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
  {
    ...{ id: "absence", kind: "taxable", name: "Falta sin justificar", base: ["basic", "seniority"] },
    ...{ form: { ...day, divisor: "daysForAbsence" }, isLess: true },
  },
  {
    ...{ id: "extra50", kind: "taxable", name: "Horas extra al 50 %", base: usualPay },
    form: { ...minute, units: "extraMinutes50", part: 3, whole: 120 },
  },
  {
    ...{ id: "extra100", kind: "taxable", name: "Horas extra al 100 %", base: usualPay },
    form: { ...minute, units: "extraMinutes100", part: 2, whole: 60 },
  },
  {
    ...{ id: "holiday", kind: "taxable", name: "Feriado trabajado", base: usualPay },
    form: {
      type: "units",
      units: "holidays",
      part: 1,
      whole: 1,
      divisor: "daysForHoliday",
      measure: "month",
    },
  },
];

const attendance = (choices: CountingChoices): Concept => ({
  ...{ id: "attendance", kind: "taxable", name: "Asistencia y puntualidad" },
  ...{ form: { type: "part", whole: 12 }, absencesAllowed: 1 },
  base: ["basic", "seniority", "absence", ...(choices.attendanceCountsExtras ? extras : [])],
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

export const paidConcepts = (choices: CountingChoices = proposedChoices): Concept[] => [
  ...taxable,
  attendance(choices),
  ...nonTaxable(choices),
];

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
