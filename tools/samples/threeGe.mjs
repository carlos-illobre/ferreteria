// CU-05: 3GE's invented list: one sheet with its header in row 1, a row with only the brand before its products, an empty
// one after them, and the price of the unit when a whole pack is bought. All its products, codes and prices are made up.
import { noise, rounded, sheetOf } from "./invented.mjs";

const head = ["Código", "Descripción", "Precio Unitario", "Bulto", "Precio Bulto"];

// Group, letters of its codes, what it sells and its sizes. Two spaces in a description: as the supplier types them.
const groups = [
  [
    "Cintaflex",
    "CFCINT",
    "Cinta Delgada",
    ["12mm X 50 Mts", "19mm X 50 Mts", "24mm X 50 Mts", "48mm X 50 Mts"],
  ],
  ["Cintaflex", "CFENMA", "Cinta Enmascarar ", ["12mm X 40 Metros", "18mm X 40 Metros", "24mm X 40 Metros"]],
  [
    "Abrasur",
    "ABDISC",
    'Disco Fibra 4,5"',
    ["Grano 36 Marrón", "Grano 50 Verde", "Grano 80 Amarillo", "Grano 120"],
  ],
  ["Pegatodo", "PGADHE", "Adhesivo Uso General X", ["100 Grs", "250 Grs", "500 Grs", "1 Kg"]],
  ["Dr. Öhler", "DOLUBR", "Lubricante En Aerosol", ["180 Ml", "260 Ml", "400 Ml"]],
  ["Lumina 4K", "LUPILA", "Pila Alcalina", ["Aa X 2", "Aaa X 4", "9v", "Cr2032"]],
  ["Norvale", "NVSIER", "Sierra Copa Bimetal", ["19 Mm", "25 Mm", "32 Mm", "44 Mm", "51 Mm", "64 Mm"]],
  ["Varios", "VRCAND", "Candado Bronce", ["20 Mm", "30 Mm", "40 Mm", "50 Mm"]],
  ["Varios", "VRGUAN", "Guante Moteado Talle", ["8", "9", "10"]],
  ["Zócalo", "ZCBURL", "Burlete Autoadhesivo", ["6mm X 5mt", "9mm X 5mt", "12mm X 5mt"]],
];
const packs = [12, 24, 1, 100, 6, 48];

// The ones of the control table and the rare ones; every other price comes from its seed.
const known = {
  CFCINTSA0101: [32875, 12, 31231.25],
  CFCINTSA0102: [51890.45, 12, 49295.93],
  // The pack costs the same per unit.
  ABDISCSA0303: [3318.6, 100, 3318.6],
  LUPILASA0604: [1275, 50, 1275],
};
// Displays nobody sells: a price of one cent.
const displays = [
  ["Cintaflex", "CFEXHISA0901", "Cintaflex Exhibidor"],
  ["Pegatodo", "PGEXHISA0902", "Pegatodo Exhibidor 1 A 13"],
  ["Zócalo", "ZCEXHISA0903", "Burletes Muestrario"],
];

const seeded = (seed) => {
  const price = rounded(700 + noise(seed + 540) * 52000, 2);
  return [price, packs[seed % 6], seed % 3 === 0 ? price : rounded(price * 0.95, 2)];
};

const products = groups.flatMap(([group, letters, name, sizes], g) =>
  sizes.map((size, i) => {
    const code = `${letters}SA${String((g + 1) * 100 + i + 1).padStart(4, "0")}`;
    return [group, [code, `${name} ${size}`, ...(known[code] ?? seeded(g * 10 + i))]];
  }),
);
const all = [...products, ...displays.map(([group, code, name]) => [group, [code, name, 0.01, 1, 0.01]])];

const names = [...new Set(groups.map(([group]) => group))];
const empty = [null, null, null, null, null];
const rows = [
  head,
  ...names.flatMap((name, at) => [
    ...(at > 0 ? [empty] : []),
    [name, null, null, null, null],
    ...all.filter(([group]) => group === name).map(([, row]) => row),
  ]),
];
const merged = rows.flatMap((row, at) => (row[0] !== null && row[1] === null ? [[at, 4]] : []));

export const threeGeList = () => ({ Lista: sheetOf(rows, { widths: [16, 60, 16, 16, 16], merged }) });
