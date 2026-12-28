// RF-RS-14 RF-RS-60: what is taken off a shop worker's pay and what the business pays on top
// (docs/analisis/recibos-de-sueldo.md §3). Health and dues are also worked out on what pays no contributions; pension and PAMI
// are not (agreement of March 2026). Every rate and amount is a value with its months and source.
import type { BaseRules, Concept, CostGroup, DatedValue, Values } from "./monthTypes";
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

const socialRules: BaseRules = {
  cut: { byTime: "contributionCut", asIs: "smallPayrollCut" },
  floor: "leastBase",
};
const ownRules: BaseRules = { floor: "leastBase", cap: "greatestBase" };

const taken: readonly Due[] = [
  {
    ...{ id: "pension", name: "Jubilación", group: "socialSecurity", isByLaw: true },
    form: { type: "percent", rate: "pensionRate", rules: ownRules },
  },
  {
    ...{ id: "pami", name: "Ley 19.032 (PAMI)", group: "pami", isByLaw: true },
    form: { type: "percent", rate: "pamiRate", rules: ownRules },
  },
  // LCT art. 92 ter 4: part time pays health as a full-time worker of the same category.
  {
    ...{ id: "health", name: "Obra social", group: "health", isOnGross: true, isByLaw: true },
    form: { type: "percent", rate: "healthRate", isFullTime: true },
  },
  {
    ...{ id: "union", name: "Sindicato", group: "union", isOnGross: true },
    form: { type: "percent", rate: "unionRate" },
  },
  {
    ...{ id: "federation", name: "FAECYS", group: "union", isOnGross: true },
    form: { type: "percent", rate: "federationRate" },
  },
];

const paidOnTop: readonly Due[] = [
  {
    ...{ id: "workRisk", name: "ART", group: "workRisk", isOnGross: true },
    form: { type: "percent", rate: "workRiskRate", plus: "workRiskSum" },
  },
  {
    ...{ id: "socialSecurity", name: "Jubilación y seguridad social", group: "socialSecurity" },
    form: { type: "percent", rate: "socialSecurityRate", rules: socialRules },
  },
  {
    ...{ id: "employerPami", name: "PAMI", group: "pami" },
    form: { type: "percent", rate: "employerPamiRate", rules: socialRules },
  },
  {
    ...{ id: "laborFund", name: "Fondo de Asistencia Laboral", group: "laborFund" },
    form: { type: "percent", rate: "laborFundRate", rules: socialRules },
  },
  {
    ...{ id: "employerHealth", name: "Obra social", group: "health", isOnGross: true },
    form: { type: "percent", rate: "employerHealthRate", isFullTime: true },
  },
  {
    ...{ id: "lifeInsurance", name: "Seguro de vida obligatorio", group: "lifeInsurance" },
    form: { type: "flat", value: "lifeInsurance" },
  },
  {
    ...{ id: "agreementHealth", name: "OSECAC", group: "health" },
    form: { type: "flat", value: "agreementHealth" },
  },
  { ...{ id: "training", name: "INACAP", group: "chambers" }, form: { type: "flat", value: "training" } },
  {
    ...{ id: "retirement", name: "Seguro La Estrella", group: "union" },
    form: { type: "percent", rate: "retirementRate" },
  },
  {
    ...{ id: "agreementLife", name: "Seguro de vida del convenio", group: "union" },
    form: { type: "flat", value: "agreementLife" },
  },
];

// The deductions and the contributions on top of what is paid, whatever its concepts are.
export const dueConcepts = (paid: readonly Concept[]): Concept[] => {
  const taxable = paid.filter(({ kind }) => kind === "taxable").map(({ id }) => id);
  const gross = paid.map(({ id }) => id);
  const conceptOf =
    (kind: LineKind) =>
    ({ isOnGross, ...due }: Due): Concept => ({ ...due, kind, base: isOnGross ? gross : taxable });
  return [...taken.map(conceptOf("deduction")), ...paidOnTop.map(conceptOf("employer"))];
};

const inForce = (value: number, source: string): DatedValue[] => [
  { from: "2026-12", until: null, value, source },
];
const lawOf = (path: string): string =>
  `https://www.argentina.gob.ar/normativa/nacional/${path}/actualizacion`;
const pensionLaw = lawOf("ley-24241-639");
const healthLaw = lawOf("ley-23660-62");
const contributionLaw = lawOf("ley-27541-333564");
const agreement = "https://www.trabajo.gba.gov.ar/delegaciones/biblioteca_deles/CCT%20130-1975.pdf";
// ANSES 327/2026, art. 3: renewed every month (heldBase.ts).
const bases = "https://www.estudioalvarezg.com/2026/12/anses-reso-327-2026.html";
const inDecember = (value: number): DatedValue[] => [
  { from: "2026-12", until: "2026-12", value, source: bases },
];

// The rates of the law and the agreement, the same for every business.
export const dueValues: Values = {
  pensionRate: inForce(1100, pensionLaw),
  pamiRate: inForce(300, lawOf("ley-19032-16081")),
  healthRate: inForce(300, healthLaw),
  employerHealthRate: inForce(600, healthLaw),
  unionRate: inForce(200, agreement),
  federationRate: inForce(50, agreement),
  leastBase: inDecember(15283861),
  greatestBase: inDecember(496718395),
  contributionCut: inForce(700368, contributionLaw),
};

export interface EmployerFacts {
  // The MiPyME certificate, in force that month.
  hasSmallBusinessCertificate: boolean;
  // How many people the business employs.
  payrollSize: number;
}

const funds = "https://ampestudio.com.ar/wp-content/uploads/2026/10/aviso_348365.pdf";
const lifeLaw =
  "https://contadoresenred.com/seguro-colectivo-de-vida-obligatorio-importe-a-partir-del-devengado-marzo-2026/";
const health = "https://jorgevega.com.ar/laboral/2584-empleados-comercio-acuerdo-marzo-2026.html";

// Ley 27.541 art. 23: up to 25 employees, $ 10.000 a month more for the whole payroll, here shared among them.
const smallPayrollCut = (size: number): number => (size > 25 ? 0 : Math.floor(1_000_000 / size));

// What comes proposed for the business, to be confirmed (RF-RS-62). The labour fund comes out of the 18 %, whose total
// does not change (Ley 27.802 arts. 60 and 76; Decreto 1228/2026: from December 2026). The work risk insurance, the
// training institute, the retirement insurance and the agreement's life insurance have no proposal: they are missing until someone
// fills them in.
export const employerProposals = ({ hasSmallBusinessCertificate, payrollSize }: EmployerFacts): Values => {
  const [social, pami, fund] = hasSmallBusinessCertificate ? [1413, 137, 250] : [1550, 150, 100];
  return {
    socialSecurityRate: inForce(Number(social), funds),
    employerPamiRate: inForce(Number(pami), funds),
    laborFundRate: inForce(Number(fund), funds),
    smallPayrollCut: inForce(smallPayrollCut(payrollSize), contributionLaw),
    lifeInsurance: [{ from: "2026-12", until: "2027-02", value: 42462, source: lifeLaw }],
    agreementHealth: [{ from: "2026-12", until: "2031-03", value: 2800000, source: health }],
  };
};
