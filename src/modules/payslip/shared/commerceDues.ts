// RF-RS-14 RF-RS-60: what is taken off a shop worker's pay and what the business pays on top
// (docs/analisis/recibos-de-sueldo.md §3). Health and dues are also worked out on what pays no contributions; pension and PAMI
// are not (agreement of March 2026). Every rate and amount is a value with its months and source
// (commerceDueValues.ts).
import type { CountingChoices } from "./commerceChoices";
import type { BaseRules, Concept, CostGroup } from "./monthTypes";
import type { LineKind } from "./types";

interface Due {
  id: string;
  name: string;
  group: CostGroup;
  form: Concept["form"];
  isByLaw?: true;
  // Worked out on all the pay, not only on what pays contributions.
  isOnGross?: true;
}

const socialRules = ({ absenceLowersCut, isBonusApart }: CountingChoices): BaseRules => ({
  isBonusApart,
  cut: { byTime: "contributionCut", asIs: "smallPayrollCut", isLessAbsences: absenceLowersCut },
  floor: "leastBase",
});
const capOf = ({ isCapByDays, isBonusApart }: CountingChoices): BaseRules => ({
  ...{ cap: "greatestBase", isCapByDays, isBonusApart },
});

const takenOf = (choices: CountingChoices): Due[] => [
  {
    ...{ id: "pension", name: "Jubilación", group: "socialSecurity", isByLaw: true },
    form: { type: "percent", rate: "pensionRate", rules: { floor: "leastBase", ...capOf(choices) } },
  },
  {
    ...{ id: "pami", name: "Ley 19.032 (PAMI)", group: "pami", isByLaw: true },
    form: { type: "percent", rate: "pamiRate", rules: { floor: "leastBase", ...capOf(choices) } },
  },
  // LCT art. 92 ter 4: part time pays health as a full-time worker of the same category. What the employee pays has a
  // greatest base too (ARCA, guide 18 of the Libro de Sueldos Digital, base 4); what the business pays, not.
  {
    ...{ id: "health", name: "Obra social", group: "health", isOnGross: true, isByLaw: true },
    form: { type: "percent", rate: "healthRate", rules: { ...capOf(choices), isLeastFullTime: true } },
  },
  {
    ...{ id: "union", name: "Sindicato, art. 100 del convenio", group: "union", isOnGross: true },
    form: { type: "percent", rate: "unionRate" },
  },
  {
    ...{ id: "federation", name: "FAECYS, art. 100 del convenio", group: "union", isOnGross: true },
    form: { type: "percent", rate: "federationRate" },
  },
];

// Fixed amounts, and what the agreement asks for.
const fixedOf = (choices: CountingChoices): Due[] => [
  {
    id: "lifeInsurance",
    name: "Seguro de vida obligatorio",
    group: "lifeInsurance",
    form: { type: "flat", value: "lifeInsurance" },
  },
  {
    id: "agreementHealth",
    name: "Contribución OSECAC",
    group: choices.agreementHealthGroup,
    form: { type: "flat", value: "agreementHealth" },
  },
  {
    id: "training",
    name: "Contribución INACAP",
    group: "chambers",
    form: { type: "flat", value: "training" },
  },
  {
    ...{ id: "retirement", name: "Seguro de retiro La Estrella", group: "union" },
    form: { type: "percent", rate: "retirementRate" },
  },
  {
    id: "agreementLife",
    name: "Seguro de vida del convenio",
    group: "union",
    form: { type: "flat", value: "agreementLife" },
  },
];

const paidOnTopOf = (choices: CountingChoices): Due[] => [
  {
    ...{ id: "workRisk", name: "ART", group: "workRisk", isOnGross: true },
    form: { type: "percent", rate: "workRiskRate", plus: "workRiskSum" },
  },
  {
    ...{ id: "socialSecurity", name: "Contribución Jubilación y seguridad social", group: "socialSecurity" },
    form: { type: "percent", rate: "socialSecurityRate", rules: socialRules(choices) },
  },
  {
    ...{ id: "employerPami", name: "Contribución PAMI", group: "pami" },
    form: { type: "percent", rate: "employerPamiRate", rules: socialRules(choices) },
  },
  {
    ...{ id: "laborFund", name: "Fondo de Asistencia Laboral", group: "laborFund" },
    form: { type: "percent", rate: "laborFundRate", rules: socialRules(choices) },
  },
  {
    ...{ id: "employerHealth", name: "Contribución Obra Social", group: "health", isOnGross: true },
    form: {
      type: "percent",
      rate: "employerHealthRate",
      rules: { isLeastFullTime: true, isBonusApart: choices.isBonusApart },
    },
  },
  ...fixedOf(choices),
];

// The deductions and the contributions on top of what is paid, whatever its concepts are.
export const dueConcepts = (paid: readonly Concept[], choices: CountingChoices): Concept[] => {
  const counted = paid.filter(({ isOutsideDues }) => !isOutsideDues);
  const taxable = counted.filter(({ kind }) => kind === "taxable").map(({ id }) => id);
  const gross = counted.map(({ id }) => id);
  const conceptOf =
    (kind: LineKind) =>
    ({ isOnGross, ...due }: Due): Concept => ({ ...due, kind, base: isOnGross ? gross : taxable });
  return [
    ...takenOf(choices).map(conceptOf("deduction")),
    ...paidOnTopOf(choices).map(conceptOf("employer")),
  ];
};
