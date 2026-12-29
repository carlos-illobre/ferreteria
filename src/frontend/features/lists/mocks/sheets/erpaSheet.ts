// CU-27: an invented sheet with its header on row 1 and thirteen columns, as a system exports it.
import type { SheetTab } from "@shared/lists/sheetTypes";
import { mockNoise, mockTab, padded, type MockRow } from "./mockTab";

const head = [
  "ListaPrecio_Id",
  "DescripcionLista",
  "Producto_id",
  "Marca_Id",
  "CantidadCaja",
  "Envase",
  "Presentacion",
  "DescripcionGrupo",
  "Descripcion",
  "ListaPrecio",
  "PrecioSugerido",
  "PRECIO_SUGERIDO_ONLINE",
  "CodigoBarra",
];

type Known = [facts: string[], price: number, id: string];
// Products of the mocks.
const known: Known[] = [
  [
    [
      "SBD TR PR 100 E",
      "SUPRABOND",
      "12",
      "ESTUCHE",
      "100 ml",
      "Varios",
      "ADHESIVO DE CONTACTO SUPRABOND TRANSPARENTE 100 ML",
    ],
    7399.9,
    "p4",
  ],
  [
    ["3MELAIUH0464", "3M", "10", "ROLLO", "20 m", "Varios", "CINTA AISLADORA 3M TEMFLEX 1550 AZUL 20 M"],
    2198.25,
    "p2",
  ],
  [
    ["PZA AJ P6", "BULIT", "6", "BLISTER", '6"', "Varios", 'LLAVE AJUSTABLE PROFESIONAL 6" SERIE 700 CR-V'],
    9420.1,
    "p3",
  ],
];
const things = [
  ["SIERRA COPA BIMETAL BULIT", "Sierras", "BULIT"],
  ["ADHESIVO DE MONTAJE SUPRABOND", "Adhesivos", "SUPRABOND"],
  ["PINZA PICO DE LORO BULIT", "Pinzas", "BULIT"],
  ["CINTA DOBLE FAZ SUPRABOND", "Cintas", "SUPRABOND"],
  ["LLAVE TUBO CRIQUE BULIT", "Llaves", "BULIT"],
] as const;

const invented = (at: number): Known => {
  const [name, group, brand] = things[at % 5] ?? things[0];
  const size = 10 + (at % 40);
  const facts = [
    `${brand.slice(0, 3)} ${padded(at, 4)} B`,
    brand,
    `${6 + (at % 4) * 6} blisters`,
    "BLISTER",
    `${size} mm`,
    group,
    `${name} ${size} MM N° ${at}`,
  ];
  return [facts, 900 + mockNoise(at + 50) * 42000, `mock-erpa-${at}`];
};

// The file has its prices without a format: no thousands.
const plain = (value: number): string => value.toFixed(2).replace(".", ",");

const rowOf = (at: number): MockRow => {
  const [facts, price, id] = known[at] ?? invented(at);
  return {
    cells: [
      "1",
      "comercio",
      ...facts,
      plain(price),
      plain(price * 1.609),
      plain(price * 2.12),
      String(7790000000000 + at * 7919),
    ],
    numbers: [9, 10, 11],
    products: [{ id, from: 0, to: 12 }],
  };
};

export const erpaSheet = (): SheetTab[] => [
  mockTab("Principal", [{ cells: head }, ...Array.from({ length: 729 }, (_, at) => rowOf(at))], {
    head: 0,
    nameColumn: 8,
  }),
];
