// RF-RS-32: the detail of the cost by groups and its chart (Decreto 407/2026, Annex III).
import type { CostShare } from "../shared/costGroups";
import type { CostGroup } from "../shared/monthTypes";
import { formatMoney } from "./formatMoney";
import type { PayslipSheet } from "./payslipSheet";
import { inks, sheet, type Pen } from "./pen";

const { left, width } = sheet;
const height = 128;
const step = 11.2;
const radius = 45;

interface Slice {
  name: string;
  color: string;
  cents: number;
}

const looks: Record<Exclude<CostGroup, "other">, readonly [name: string, color: string]> = {
  socialSecurity: ["Seguridad social", "#3b6fd4"],
  health: ["Obra social", "#2f9e6e"],
  union: ["Sindical", "#d9822b"],
  pami: ["PAMI (INSSJP)", "#c94f7c"],
  workRisk: ["ART", "#7a5bd0"],
  chambers: ["Cámaras", "#b5a12a"],
  laborFund: ["Otros: fondo laboral", "#4aa3b8"],
  lifeInsurance: ["Seguro de vida", "#555"],
};

type Share = Slice & CostShare;

const none: CostShare = { group: "other", fromEmployee: 0, fromEmployer: 0 };

// The model has one row for the others: the labour fund and, when there is any, what is held back for someone else.
const sharesOf = (groups: readonly CostShare[]): Share[] => {
  const other = groups.find(({ group }) => group === "other");
  return groups.flatMap(({ group, ...own }) => {
    if (group === "other") return [];
    const added = (group === "laborFund" && other) || none;
    const fromEmployee = own.fromEmployee + added.fromEmployee;
    const fromEmployer = own.fromEmployer + added.fromEmployer;
    const [usualName, color] = looks[group];
    const name = added === none ? usualName : "Otros";
    return [{ group, fromEmployee, fromEmployer, name, color, cents: fromEmployee + fromEmployer }];
  });
};

const drawDetail = ({ doc, text }: Pen, top: number, shares: readonly Share[]): void => {
  text("Detalle de la composición salarial", [left + 6, top + 5, 200], { weight: "bold", size: 7.8 });
  const soft = { size: 6, color: inks.soft, align: "right" } as const;
  text("Empleador", [left + 128, top + 7, 62], soft);
  text("Trabajador", [left + 192, top + 7, 62], soft);
  text("Total", [left + 258, top + 7, 66], soft);
  shares.forEach(({ name, fromEmployer, fromEmployee, cents }, at) => {
    const y = top + 18 + at * step;
    text(name, [left + 6, y, 124], { weight: "semibold", size: 6.9 });
    text(formatMoney(fromEmployer), [left + 128, y, 62], { size: 6.7, align: "right" });
    const taken = fromEmployee ? formatMoney(fromEmployee) : "—";
    text(taken, [left + 192, y, 62], { size: 6.7, align: "right" });
    text(formatMoney(cents), [left + 258, y, 66], { size: 6.7, weight: "semibold", align: "right" });
  });
  const note =
    "La seguridad social del empleador incluye SIPA, Fondo Nacional de Empleo y Asignaciones Familiares.";
  const y = top + 21 + shares.length * step;
  doc
    .font("regular")
    .fontSize(6)
    .fillColor(inks.soft)
    .text(note, left + 6, y, { width: 318 });
};

const drawPie = ({ doc }: Pen, top: number, { slices, cost }: { slices: Slice[]; cost: number }): void => {
  const [x, y] = [left + 384, top + 72];
  const pointAt = (angle: number): string =>
    `${x + radius * Math.cos(angle)},${y + radius * Math.sin(angle)}`;
  let start = -Math.PI / 2;
  for (const { cents, color } of slices) {
    const end = start + (cents / cost) * 2 * Math.PI;
    const isLong = end - start > Math.PI ? 1 : 0;
    const path = `M${x},${y} L${pointAt(start)} A${radius},${radius} 0 ${isLong} 1 ${pointAt(end)} Z`;
    doc.path(path).lineWidth(0.8).fillAndStroke(color, "#fff");
    start = end;
  }
};

const percentOf = (cents: number, cost: number): string => {
  const percent = (cents / cost) * 100;
  return `${percent.toFixed(percent < 0.1 ? 2 : 1).replace(".", ",")} %`;
};

const drawLegend = (
  { doc, text }: Pen,
  top: number,
  { slices, cost }: { slices: Slice[]; cost: number },
): void => {
  slices.forEach(({ name, color, cents }, at) => {
    const y = top + 20 + at * step;
    doc.rect(left + 436, y + 1.5, 5.5, 5.5).fill(color);
    text(name, [left + 445, y, 60], { size: 6.1 });
    text(percentOf(cents, cost), [left + width - 34, y, 28], {
      size: 6.1,
      weight: "semibold",
      align: "right",
    });
  });
};

export const drawCost = (pen: Pen, { groups, totals }: PayslipSheet, top: number): number => {
  const shares = sharesOf(groups);
  const slices: Slice[] = [{ name: "Sueldo neto", color: "#8a8a96", cents: totals.net }, ...shares];
  if (slices.reduce((sum, { cents }) => sum + cents, 0) !== totals.cost) {
    throw new Error("The groups and the net do not add to the cost");
  }
  pen.box([left, top, width], height);
  drawDetail(pen, top, shares);
  pen.text("Costo total empleador", [left + 334, top + 5, width - 340], { weight: "bold", size: 7.8 });
  drawPie(pen, top, { slices, cost: totals.cost });
  drawLegend(pen, top, { slices, cost: totals.cost });
  return top + height;
};
