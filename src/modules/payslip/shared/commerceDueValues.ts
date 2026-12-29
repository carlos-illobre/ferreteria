// RF-RS-20 RF-RS-22 RF-RS-62: the rates and amounts of what is taken off a shop worker's pay and of what the business pays on
// top, each with its months and its source, and what comes proposed for a business.
import { categories } from "./commerceScale";
import type { DatedValue, Values } from "./monthTypes";

const inForce = (value: number, source: string): DatedValue[] => [
  { from: "2026-12", until: null, value, source },
];
const lawOf = (path: string): string =>
  `https://www.argentina.gob.ar/normativa/nacional/${path}/actualizacion`;
const pensionLaw = lawOf("ley-24241-639");
const healthLaw = lawOf("ley-23660-62");
const contributionLaw = lawOf("ley-27541-333564");
const suspension =
  "https://www.ignacioonline.com.ar/empleados-de-comercio-prorrogan-por-6-meses-el-25-de-aporte-solidario-y-ultraactividad/";
const whileSuspended = (value: number): DatedValue[] => [
  { from: "2026-12", until: "2027-04", value, source: suspension },
];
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
  // Ley 27.802 art. 133 caps them; a judge suspended it for this agreement on 27/03/2026 and, on 04/11/2026, for six more
  // months. Whole months only: from May 2027 someone has to look again.
  unionRate: whileSuspended(200),
  federationRate: whileSuspended(50),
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

// Ley 27.541 art. 23: up to 25 employees, $ 10.000 a month more for the whole payroll, here shared among them. A payroll that
// is not a number of people gives no value: it is asked.
const smallPayrollCut = (size: number): DatedValue[] =>
  Number.isSafeInteger(size) && size >= 1
    ? inForce(size > 25 ? 0 : Math.floor(1_000_000 / size), contributionLaw)
    : [];

// INACAP's circular for October to December 2026: 0,50 % of the lowest basic pay (Maestranza A), so another amount every
// month. From January on, the same share of the scale already agreed, until there is a new circular.
const inacap = "https://jorgevega.com.ar/pdfs/comercio/inacap/2026-10a12.pdf";
const training = categories
  .filter(({ id }) => id === "servicesA")
  .flatMap(({ basic }) =>
    basic.map((dated) => ({ ...dated, value: Math.round(dated.value / 200), source: inacap })),
  );

// What comes proposed for the business, to be confirmed (RF-RS-62). The labour fund comes out of the 18 %, whose total
// does not change (Ley 27.802 arts. 60 and 76; Decreto 1228/2026: from December 2026). The work risk insurance,
// the retirement insurance and the agreement's life insurance have no proposal: they are missing until someone
// fills them in.
export const employerProposals = ({ hasSmallBusinessCertificate, payrollSize }: EmployerFacts): Values => {
  const [social, pami, fund] = hasSmallBusinessCertificate ? [1413, 137, 250] : [1550, 150, 100];
  return {
    socialSecurityRate: inForce(Number(social), funds),
    employerPamiRate: inForce(Number(pami), funds),
    laborFundRate: inForce(Number(fund), funds),
    smallPayrollCut: smallPayrollCut(payrollSize),
    training,
    lifeInsurance: [{ from: "2026-12", until: "2027-02", value: 42462, source: lifeLaw }],
    agreementHealth: [{ from: "2026-12", until: "2031-03", value: 2800000, source: health }],
  };
};
