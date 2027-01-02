// The mock sample of five products to confirm (ADR-0067 §7), as the approved drawings have it: read from «Gremio», and corrected to
// «Contado».
import type { SampleProduct, SheetSample } from "@shared/lists/sheetPathTypes";

const titles = ["Cód.", "Artículo", "Marca", "Lista", "Gremio", "Contado", "Público", "IVA", "Oferta"];
const rows: [row: number, cells: string[]][] = [
  [
    12,
    [
      "TAF-081",
      'Tornillo autoperforante 8 x 1" zincado x 500',
      "Ferrosur",
      "12.450,00",
      "9.337,50",
      "8.403,75",
      "16.185,00",
      "21",
      "",
    ],
  ],
  [
    87,
    [
      "LAT-204",
      "Látex interior mate blanco lavable x 20 L",
      "Tonalia",
      "98.400,00",
      "73.800,00",
      "66.420,00",
      "127.920,00",
      "21",
      "59.900 al 31/12",
    ],
  ],
  [
    240,
    [
      "CAB-025",
      "Cable unipolar 2,5 mm² celeste antillama x 100 m",
      "Cablenor",
      "61.200,00",
      "45.900,00",
      "41.310,00",
      "79.560,00",
      "21",
      "",
    ],
  ],
  [
    533,
    [
      "AMO-115",
      "Amoladora angular 115 mm 850 W con disco, llave y maletín",
      "Torvax",
      "84.000,00",
      "63.000,00",
      "56.700,00",
      "109.200,00",
      "10,5",
      "",
    ],
  ],
  [
    910,
    [
      "GEN-770",
      "Bisagra munición 3½ hierro pulido",
      "",
      "1.860,00",
      "1.395,00",
      "1.255,50",
      "2.418,00",
      "21",
      "",
    ],
  ],
];

const plain = (text: string): { text: string | null; note: null } => ({ text: text || null, note: null });

// price: the column it is read from; before: the one it was.
const productOf = ([row, cells]: (typeof rows)[number], price: number, before?: number): SampleProduct => {
  const at = (column: number): string => cells[column] ?? "";
  const [offer = "", until] = at(8).split(" al ");
  return {
    tab: "Lista",
    row,
    data: {
      code: plain(at(0)),
      name: plain(at(1)),
      brand: plain(at(2)),
      price: { ...plain(`$ ${at(price)}`), ...(before === undefined ? {} : { before: `$ ${at(before)}` }) },
      vat: plain(`${at(7)} %`),
      offer: offer ? { text: `$ ${offer}`, note: `hasta el ${until}` } : plain(""),
    },
    cells: cells.map((text, column) => ({
      ...{ column, title: titles[column] ?? "", text },
      isUsed: [0, 1, 2, price, 7, 8].includes(column),
    })),
  };
};

const sample = { productCount: 1284, priceLabel: "Precio sin IVA" };

export const readSample: SheetSample = {
  ...{ ...sample, round: 1, correction: null },
  products: rows.map((row) => productOf(row, 4)),
};

export const correctedSample: SheetSample = {
  ...{ ...sample, round: 2 },
  products: rows.map((row) => productOf(row, 5, 4)),
  correction: {
    ask: "Cambió el precio de los cinco. ¿Ahora están bien?",
    note: "El precio sale ahora de la columna «Contado», en toda la lista.",
    back: "Volver a «Gremio»",
  },
};
