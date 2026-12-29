// RF-RS-20 RF-RS-56: the pay scale of the shop workers' agreement (Empleados de Comercio, CCT 130/75), agreed on
// 27/10/2026 and written month by month, December 2026 to May 2027, in FAECYS's circular of 28/10/2026. The tasks are
// the agreement's articles 5 to 10, in plain words. Minors and the extra of some cashiers and drivers are not here.
import type { DatedValue, Month } from "./monthTypes";

export const scaleSource =
  "https://www.faecys.org.ar/faecys/wp-content/uploads/2026/10/CIRCULAR-ESCALAS-ACUERDO-OCTUBRE-2026-CCT-130.pdf";

export interface Category {
  id: string;
  group: string;
  name: string;
  tasks: string;
  // The month's basic pay, full time, in cents.
  basic: DatedValue[];
}

export const scaleMonths: readonly Month[] = [
  ...["2026-12", "2027-01", "2027-02"],
  ...["2027-03", "2027-04", "2027-05"],
];

const monthly = (cents: (step: number) => number): DatedValue[] =>
  scaleMonths.map((month, step) => ({
    ...{ from: month, until: month, value: cents(step), source: scaleSource },
  }));

// Each month from December $ 20.000 pass from these sums to every basic pay, until none is left in May. The agreement of
// 22/07/2026 does not say which of the two goes first: Ignacio Online's receipt of December takes it from the raise.
const passing = 2_000_000;
export const fixedSums: Readonly<Record<"raise" | "recovery", DatedValue[]>> = {
  raise: monthly((step) => Math.max(0, 8_000_000 - step * passing)),
  recovery: monthly((step) => (step < 5 ? passing : 0)),
};

type Row = readonly [letter: string, pesosInDecember: number, tasks: string];

const groupOf = (id: string, [group, name]: readonly [string, string], rows: readonly Row[]): Category[] =>
  rows.map(([letter, pesos, tasks]) => ({
    ...{ id: `${id}${letter}`, group, name: `${name} ${letter}`, tasks },
    basic: monthly((step) => pesos * 100 + step * passing),
  }));

export const categories: readonly Category[] = [
  ...groupOf(
    "sales",
    ["Ventas", "Vendedor"],
    [
      ["A", 1_296_165, "Degustadores"],
      ["B", 1_323_091, "Vende y atiende al público; promotores"],
      ["C", 1_332_061, "Encargado de segunda"],
      ["D", 1_351_804, "Jefe de segunda o encargado de primera"],
    ],
  ),
  ...groupOf(
    "cashier",
    ["Cajeros", "Cajero"],
    [
      ["A", 1_296_165, "Solo cobra, de contado o a crédito"],
      ["B", 1_302_449, "Cobra y hace tareas administrativas de la caja"],
      ["C", 1_310_526, "De entidades financieras"],
    ],
  ),
  ...groupOf(
    "office",
    ["Administrativos", "Administrativo"],
    [
      ["A", 1_291_680, "Recibe y repone mercadería, archivo, oficina en general"],
      ["B", 1_297_068, "Prepara pedidos, controla documentos, secretaría"],
      ["C", 1_302_449, "Facturación, cuentas corrientes, sueldos"],
      ["D", 1_318_603, "Compras, ayudante de contador, presupuestos"],
      ["E", 1_332_061, "Encargado de segunda"],
      ["F", 1_351_804, "Segundo jefe o encargado de primera"],
    ],
  ),
  ...groupOf(
    "assistant",
    ["Auxiliares", "Auxiliar"],
    [
      ["A", 1_296_165, "Embala, arma y repara mercadería y muebles; ayudante de chofer"],
      ["B", 1_305_139, "Oficios: cerrajero, carpintero, herrero"],
      ["C", 1_334_754, "Capataz"],
    ],
  ),
  ...groupOf(
    "specialist",
    ["Auxiliares especializados", "Auxiliar especializado"],
    [
      ["A", 1_306_938, "Dibujante, decorador, fotógrafo, demostrador y similares"],
      ["B", 1_323_088, "Vidrierista, traductor y otras especialidades"],
    ],
  ),
  ...groupOf(
    "services",
    ["Maestranza y servicios", "Maestranza"],
    [
      ["A", 1_278_222, "Limpieza, reparto a pie, carga y descarga, vigilancia"],
      ["B", 1_281_807, "Acomoda mercadería, empaqueta para el reparto"],
      ["C", 1_294_369, "Marca y etiqueta mercadería, estiba"],
    ],
  ),
];
