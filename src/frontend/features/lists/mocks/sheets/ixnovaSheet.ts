// CU-27: an invented sheet with a letterhead, its header on row 9, groups in the middle and three tabs.
import type { SheetTab } from "@shared/lists/sheetTypes";
import { families, knownProducts, type Family } from "./ixnovaFamilies";
import { mockNoise, mockPesos, mockTab, padded, type MockRow } from "./mockTab";

const notes = [
  "IXNOVA (planilla inventada para esta muestra)",
  "LISTA DE PRECIOS - 25/11/2026",
  "Av. Inventada 1234, Ciudad de Ejemplo",
  "Tel.: 0000-0000  ·  Lun. a vie. de 8 a 17 hs.  ·  ventas@ejemplo.com",
  "Precios netos, SIN IVA. Vigentes a la fecha de emisión.",
  "Los precios pueden cambiar sin aviso. Consultar stock antes de hacer el pedido.",
  "",
  "",
];

// Which product of the families, and in which repetition of them.
interface Place {
  round: number;
  f: number;
  i: number;
  j: number;
}

const productRow = ([, brand, names, sizes, pack]: Family, { round, f, i, j }: Place): MockRow => {
  const own = round === 0 ? knownProducts[`${f}-${i}-${j}`] : undefined;
  const seed = round * 1000 + f * 100 + i * 10 + j;
  const price = own ? own[2] : Math.round((400 + mockNoise(seed) * 38000) * 100) / 100;
  const series = round ? `${names[i]} S${round + 1}`.replace("SILICONA", "SELLADOR") : names[i];
  const cells = [
    brand,
    own ? own[0] : `00${padded(20000 + seed * 7, 5)}/${j + 1}`,
    own ? own[1] : `${series} ${sizes[j]}`,
  ];
  // One the supplier left without a price: its parser could not read it.
  if (round === 0 && f === 1 && i === 1 && j === 2)
    return { cells: [...cells, "consultar", "", "21%"], numbers: [5] };
  const units = pack === "u." ? 1 : Number(pack.slice(2));
  return {
    cells: [...cells, mockPesos(price * units), mockPesos(price), "21%"],
    numbers: [3, 4, 5],
    products: [{ id: own ? own[3] : `mock-${seed}`, from: 0, to: 5 }],
  };
};

const groupRow = (group: string, round: number, f: number): MockRow => ({
  cells: [
    round
      ? `Grupo : ${padded(round * families.length + f + 1, 2)}${group.slice(2)} (serie ${round + 1})`
      : `Grupo : ${group}`,
  ],
});

const roundRows = (round: number): MockRow[] =>
  families.flatMap((family, f) => [
    groupRow(family[0], round, f),
    ...family[2].flatMap((_, i) => family[3].map((__, j) => productRow(family, { round, f, i, j }))),
  ]);

const rowCount = 4135;

const mainRows = (): MockRow[] => {
  const rows: MockRow[] = [
    ...notes.map((note) => ({ cells: note ? [note] : [] })),
    { cells: ["Marca", "Cod Articulo", "Descripción", "Precio IXNOVA", "Precio Unitario", "IVA"] },
  ];
  for (let round = 0; rows.length < rowCount; round += 1) rows.push(...roundRows(round));
  return rows.slice(0, rowCount);
};

const changeRow = ({ cells, products }: MockRow, at: number): MockRow => {
  const before = 900 + mockNoise(at) * 20000;
  const up = mockNoise(at + 7) * 9 - 1;
  return {
    cells: [
      ...cells.slice(0, 3),
      mockPesos(before),
      mockPesos(before * (1 + up / 100)),
      `${up > 0 ? "+" : ""}${up.toFixed(1).replace(".", ",")}%`,
      at % 2 ? "Aumento de fábrica" : "Tipo de cambio",
      "25/11/2026",
    ],
    numbers: [3, 4, 5],
    products,
  };
};

const offerRow = ({ cells, products }: MockRow, at: number): MockRow => ({
  cells: [
    ...cells.slice(0, 3),
    cells[4] ?? "",
    `1 u. o más: ${mockPesos(700 + mockNoise(at) * 9000)} c/u`,
    "31/12/2026",
  ],
  numbers: [3],
  products,
});

const changeHead = [
  "Marca",
  "Cod Articulo",
  "Descripción",
  "Precio anterior",
  "Precio nuevo",
  "Variación",
  "Motivo",
  "Desde",
];
const offerHead = ["Marca", "Cod Articulo", "Descripción", "Precio de lista", "Oferta", "Vigente hasta"];

export const ixnovaSheet = (): SheetTab[] => {
  const main = mainRows();
  const products = main.filter((row) => row.products);
  return [
    mockTab("Lista de precios", main, { head: notes.length, nameColumn: 2 }),
    mockTab(
      "Cambios de precios",
      [
        { cells: ["CAMBIOS DE PRECIOS - desde la lista del 18/11/2026"] },
        { cells: [] },
        { cells: changeHead },
        ...products
          .slice(0, 180)
          .filter((_, at) => at % 3 !== 1)
          .map(changeRow),
      ],
      { head: 2, nameColumn: 2 },
    ),
    mockTab(
      "Ofertas vigentes",
      [
        { cells: ["OFERTAS VIGENTES - 25/11/2026"] },
        { cells: offerHead },
        ...products
          .slice(0, 48)
          .filter((_, at) => at % 2 === 0)
          .map(offerRow),
      ],
      { head: 1, nameColumn: 2 },
    ),
  ];
};
