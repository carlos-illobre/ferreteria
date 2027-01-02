// The mock sheets on their way (ADR-0067 §7), one per step of the approved drawings, by the id of the sheet: «Planilla nueva» goes on by
// itself through its questions and the result (mocks/sheetPathApi.ts); the others stay as they are.
import type {
  QuestionOption,
  SheetPath,
  SheetPiece,
  SheetQuestion,
  SheetStep,
} from "@shared/lists/sheetPathTypes";

const file = "Lista mayorista diciembre 2026 - Distribuidora Industrial del Oeste (actualizada).xlsx";
const supplier = "Distribuidora Industrial del Oeste";
const screw = 'Tornillo autoperforante 8 x 1" zincado x 500';

const titles = ["Cód.", "Artículo", "Marca", "Lista", "Gremio", "Contado", "Público", "IVA", "Oferta"];
const screws: SheetPiece["rows"] = [
  {
    row: 12,
    cells: ["TAF-081", screw, "Ferrosur", "12.450,00", "9.337,50", "8.403,75", "16.185,00", "21", ""],
  },
  {
    row: 13,
    cells: [
      "TAF-082",
      'Tornillo autoperforante 8 x 1¼" zincado x 500',
      "Ferrosur",
      "14.200,00",
      "10.650,00",
      "9.585,00",
      "18.460,00",
      "21",
      "",
    ],
  },
  {
    row: 14,
    cells: [
      "TAF-083",
      'Tornillo autoperforante 8 x 1½" zincado x 500',
      "Ferrosur",
      "15.800,00",
      "11.850,00",
      "10.665,00",
      "20.540,00",
      "21",
      "",
    ],
  },
];
const pieceWith = (marked: number[]): SheetPiece => ({
  tab: "Lista",
  columns: titles.map((title, at) => ({ at, title, isNumber: at > 2 && at < 8 })),
  head: 9,
  rows: screws,
  onRow: 12,
  marked,
  // Its prices; not the VAT nor the offer.
  pointable: [3, 4, 5, 6],
});

const option = (id: string, text: string, note: string): QuestionOption => ({
  ...{ id, text, note, isMoney: false },
});
const price = (id: string, text: string, title: string): QuestionOption => ({
  ...{ id, text, note: `Columna «${title}»`, isMoney: true },
});
const question = (
  said: Partial<SheetQuestion> & Pick<SheetQuestion, "id" | "ask" | "options">,
): SheetQuestion => ({
  ...{ turn: null, isBeforeImporting: false, hint: null, why: null, product: null, hasAnotherProduct: false },
  ...{
    changes: [],
    notice: null,
    solves: 1,
    canPoint: false,
    other: null,
    unknownNote: "Si no sabés, le preguntamos a otra persona.",
    unknownBy: null,
    piece: null,
  },
  ...said,
});
const product = { name: screw, note: "Ferrosur · TAF-081 · fila 12" };

const supplierQuestion = question({
  id: "supplier",
  turn: { at: 1, of: 3 },
  ask: "¿De qué proveedor es esta lista?",
  options: [
    option("new", supplier, "Proveedor nuevo. Es el nombre que dice la planilla."),
    option("known-1", "Bulonera Oeste", "Ya tiene una lista, del 07/11. Esta la reemplaza."),
  ],
  other: { label: "Es de otro", example: "Escribí el nombre del proveedor." },
  piece: {
    tab: "Lista",
    columns: [{ at: 0, title: "", isNumber: false }],
    head: null,
    rows: [
      { row: 1, cells: ["DISTRIBUIDORA INDUSTRIAL DEL OESTE"] },
      { row: 2, cells: ["Lista de precios mayorista · diciembre 2026"] },
      { row: 3, cells: ["Av. Inventada 1234, Ciudad de Ejemplo"] },
      { row: 4, cells: ["Ventas: 0000-0000 · ventas@ejemplo.com"] },
      { row: 5, cells: ["Precios sujetos a cambio sin aviso. Consultar stock antes de hacer el pedido."] },
    ],
    onRow: 1,
    marked: [],
    pointable: [],
  },
});

const priceQuestion = question({
  id: "price",
  turn: { at: 2, of: 3 },
  ask: "¿Cuál es el precio que pagamos nosotros?",
  hint: "Es el que te cobran en la factura.",
  why: "La planilla trae varios precios y no dice cuál es el nuestro. Con ese se calcula el precio de venta.",
  product,
  hasAnotherProduct: true,
  canPoint: true,
  options: [
    price("3", "$ 12.450,00", "Lista"),
    price("4", "$ 9.337,50", "Gremio"),
    price("5", "$ 8.403,75", "Contado"),
    price("6", "$ 16.185,00", "Público"),
  ],
  other: { label: "Ninguno de estos", example: "Por ejemplo: «Es el de Gremio menos el 5 %»." },
  piece: pieceWith([3, 4, 5, 6]),
});

const vatQuestion = question({
  id: "vat",
  turn: { at: 3, of: 3 },
  ask: "¿Estos precios ya incluyen el IVA?",
  hint: "Fijate en una factura: si dice este mismo precio y el IVA se suma abajo, no lo incluyen.",
  why: "La planilla no lo dice. Si nos equivocamos, el precio de venta sale con IVA de más o de menos.",
  product,
  hasAnotherProduct: true,
  options: [
    option("with", "Sí, ya lo incluyen", "Este nos cuesta $ 9.337,50 en total"),
    option("without", "No, se suma aparte", "Este nos cuesta $ 11.298,38: le falta sumar el 21 %"),
  ],
  piece: pieceWith([4]),
});

const downQuestion = question({
  id: "down",
  isBeforeImporting: true,
  ask: "Casi todos los precios bajan. ¿Es así?",
  hint: "Bajan 1.903 de 2.167 productos, un 31 % en promedio.",
  why: "No es común que baje casi toda una lista. A veces el proveedor cambió una columna de lugar o sacó el IVA de los precios.",
  changes: [
    { name: "Disco de corte 115 mm para metal", before: "$ 1.462", now: "$ 1.009" },
    { name: "Silicona acética transparente 280 ml", before: "$ 5.980", now: "$ 4.126" },
    { name: "Cinta métrica 5 m con freno", before: "$ 7.300", now: "$ 5.037" },
  ],
  options: [
    option("yes", "Sí, bajaron", "Se importa así"),
    option("no", "No, algo está mal", "No se importa, y volvemos a leerla desde cero"),
  ],
  unknownNote: "Si no sabés, le preguntamos a otra persona. Mientras tanto siguen los precios del 02/12.",
});

const columnQuestion = question({
  id: "column",
  isBeforeImporting: true,
  ask: "Hay una columna nueva: «Tamaño 20 L». ¿Qué es?",
  hint: "En la lista anterior, del 05/11, no estaba.",
  product: { name: "Látex interior mate blanco", note: "4 L: $ 21.300 · 10 L: $ 49.900 · 20 L: $ 92.700" },
  options: [
    option("size", "Un tamaño más para vender", "Agrega 148 productos de 20 L, con su precio"),
    option("unused", "Un dato que no usamos", "Se importa todo lo demás, como siempre"),
  ],
  other: { label: "Otra cosa", example: "Por ejemplo: «Es el precio por mayor»." },
  unknownNote: "Si no sabés, le preguntamos a otra persona. Mientras tanto siguen los precios del 05/11.",
  piece: {
    tab: "Lista",
    columns: ["Código", "Producto", "Línea", "Tamaño 4 L", "Tamaño 10 L", "Tamaño 20 L"].map((title, at) => ({
      at,
      title,
      isNumber: at > 2,
    })),
    head: 7,
    rows: [
      { row: 8, cells: ["1010", "Látex interior mate blanco", "Hogar", "21.300", "49.900", "92.700"] },
      { row: 9, cells: ["1012", "Látex interior satinado blanco", "Hogar", "27.800", "64.500", "119.400"] },
      {
        row: 10,
        cells: ["1030", "Látex exterior acrílico blanco", "Frentes", "31.200", "72.900", "135.800"],
      },
    ],
    onRow: 8,
    marked: [5],
    pointable: [3, 4, 5],
  },
});

const result = {
  when: "hoy, 10:04",
  productCount: 2167,
  newCount: 31,
  up: { count: 1842, averagePercent: 4.2 },
  down: { count: 57, averagePercent: -2.1 },
  sameCount: 237,
  goneCount: 18,
  unreadCount: 25,
  unread: [
    {
      title: "No tienen precio",
      note: "Dicen «consultar».",
      tab: "Lista",
      rows: [88, 131, 204, 310, 311, 312, 400, 512, 640, 702, 803, 911, 1040, 1100],
    },
    { title: "Repiten un código", note: "Quedó el primero de cada uno.", tab: "Lista", rows: [640, 1312] },
    {
      title: "Son títulos y notas",
      note: "Como «Herrajes» o «Precios sin IVA»",
      tab: "Lista",
      rows: [1, 2, 3, 40, 90, 200, 400, 900, 1400],
    },
  ],
  cellCount: 10_835,
  gone: [{ code: "3GE-0099", name: "Cinta aisladora 20 m" }],
  kept: [{ code: "3GE-0120", name: "Pincel cerda blanca N° 20" }],
};
const fresh = { sheetId: "new", file, undo: null };
const of3ge = { file: "3GE_precios_1211.xlsx", supplier: "3GE" };

// «Planilla nueva», step by step.
export const newSheetSteps = {
  processing: { ...fresh, supplier: null, step: { kind: "processing", isFirstTime: true } },
  supplier: { ...fresh, supplier: null, step: { kind: "question", question: supplierQuestion } },
  price: {
    ...fresh,
    supplier,
    undo: { id: "supplier", text: supplier },
    step: { kind: "question", question: priceQuestion },
  },
  vat: {
    ...{ ...fresh, supplier, undo: { id: "price", text: "$ 9.337,50 (Columna «Gremio»)" } },
    step: { kind: "question", question: vatQuestion },
  },
  // A little after the last answer it is imported by itself (sheetPathApi.ts).
  importing: {
    ...{ ...fresh, supplier, undo: { id: "vat", text: "No, se suma aparte" } },
    step: { kind: "importing", seconds: 10 },
  },
  imported: { ...fresh, supplier, step: { kind: "imported", result } },
} satisfies Record<string, SheetPath>;

const noKey: SheetStep = {
  kind: "noKey",
  who: "Quien administra las claves de servicios",
  canUseReader: true,
};

// What the server asks of a list with one before, as it writes it, with the longest texts.
const longName = "Amoladora angular 115 mm 850 W con disco, llave, maletín y empuñadura antivibración";
const shared = {
  ...{ turn: null, isBeforeImporting: true, hasAnotherProduct: true, piece: pieceWith([]) },
  unknownNote:
    "Si no sabés, le preguntamos a otra persona que importe listas. Mientras tanto siguen los precios de ahora.",
};
const noOther = { label: "Ninguno de estos", example: "Contalo en pocas palabras." };
const yesOrNo = (yes: string, no: string): QuestionOption[] =>
  [yes, no].map((text, at) => ({ id: `option-${at}`, text, note: null, isMoney: false }));
const longQuestions = [
  question({
    ...shared,
    ...{ id: "jump", ask: "El precio pasó de $ 9.337,50 a $ 28.012,50. ¿Está bien?", canPoint: true },
    ...{ why: "El precio sube mucho más de lo usual.", product, hasAnotherProduct: false },
    options: [
      { id: "yes", text: "Sí, vale $ 28.012,50", note: null, isMoney: false },
      {
        ...{ id: "no", text: "No: que siga con $ 9.337,50", isMoney: false },
        note: "Queda «sin actualizar» hasta la próxima lista",
      },
    ],
    piece: {
      ...pieceWith([4]),
      rows: screws.map(({ row, cells }) => ({
        row,
        cells: row === 12 ? cells.map((cell, at) => (at === 4 ? "28.012,50" : cell)) : cells,
      })),
    },
  }),
  question({
    ...shared,
    ...{ id: "renamed", ask: "¿Este código sigue siendo el mismo producto?", other: noOther },
    why: "El nombre no se parece al que tenía en la lista vigente.",
    product: { name: longName, note: "Código AMO-115-850-KIT-2026 · fila 1.533" },
    options: yesOrNo(
      "Sí, antes se llamaba «Amoladora angular profesional 4½ pulgadas 850 W c/disco y accesorios»",
      "No: que siga como estaba",
    ),
  }),
  question({
    ...shared,
    ...{ id: "recoded", ask: "¿Son los mismos productos de antes, con otro código?", solves: 38 },
    why: "El código no estaba en la lista de antes, y el nombre sí, con otro código.",
    hint: "«AMO-115 → AMO-115-850-KIT-2026», «TAF-081 → 7791234500817», «CAB-025 → CABLE-UNIP-2.5-CEL», «LAT-204 → 0020400020», «GEN-770 → GEN770/B» y 33 más",
    options: yesOrNo("Sí, cambió el código", "No, son productos nuevos"),
  }),
  question({
    ...shared,
    ...{ id: "note", ask: "¿Alguno de estos textos de la planilla cambia lo que pagamos?", product: null },
    why: "No estaban en la lista anterior, o es la primera, y podrían cambiar los precios.",
    hint: "«A LOS PRECIOS DE ESTA LISTA SE LES DEBE ADICIONAR UN 8 % POR ACTUALIZACIÓN DE COSTOS A PARTIR DEL 15/12. CONSULTAR BONIFICACIONES POR CANTIDAD CON SU VENDEDOR.», «Línea hogar», «Atendemos de 8 a 17» y 12 más",
    options: yesOrNo("No, o ya están calculados así", "Sí, cambia lo que pagamos"),
  }),
  question({
    ...shared,
    ...{ id: "mark", ask: "El precio de este producto, ¿está en pesos y es de cada uno?", other: noOther },
    why: "La planilla escribe «U$S x ciento» con el precio.",
    product: { name: longName, note: "Código AMO-115-850-KIT-2026 · fila 1.533" },
    options: yesOrNo("Sí, en pesos y de cada uno", "No: que sigan con el precio de ahora"),
  }),
];

const still: Omit<SheetPath, "undo">[] = [
  ...longQuestions.map((asked) => ({
    ...of3ge,
    sheetId: asked.id,
    step: { kind: "question" as const, question: asked },
  })),
  {
    ...{ sheetId: "unanswered", file, supplier },
    step: { kind: "question", question: { ...priceQuestion, turn: null, unknownBy: "Ana Pérez" } },
  },
  { ...of3ge, sheetId: "down", step: { kind: "question", question: downQuestion } },
  {
    ...{ sheetId: "column", file: "Tonalia lista diciembre.xlsx", supplier: "Pinturas Tonalia" },
    step: { kind: "question", question: columnQuestion },
  },
  {
    ...{ sheetId: "older", file: "3GE_precios_1015.xlsx", supplier: "3GE" },
    step: {
      kind: "older",
      older: {
        uploaded: { day: "15/10/2026", file: "3GE_precios_1015.xlsx" },
        inForce: { day: "02/12/2026", by: "Ana Pérez" },
        note: "Si importás la vieja, 1.960 productos de 3GE vuelven al precio de octubre.",
      },
    },
  },
  // The readings do not say the same, and an answer that is not what they say: the same question with another product.
  {
    ...of3ge,
    sheetId: "again",
    step: {
      kind: "question",
      question: {
        ...priceQuestion,
        ...{ id: "again", turn: null, solves: 12 },
        notice:
          "Lo que elegiste antes no es lo que leímos en la planilla. Fijate bien con este otro producto.",
      },
    },
  },
  { ...of3ge, sheetId: "imported", step: { kind: "imported", result } },
  { sheetId: "noKey", file: "Precios Bulonera Norte.xls", supplier: null, step: noKey },
  {
    ...{ sheetId: "failed", file: "Catálogo Sanitarios Paraná.xlsx", supplier: null },
    step: {
      kind: "failed",
      why: "Los precios están en una foto, no en celdas.",
      advice: "Pedile al proveedor la lista en Excel y subila acá.",
    },
  },
];

// Somebody else answered them, or nobody did.
export const otherSheets: SheetPath[] = still.map((path) => ({ ...path, undo: null }));
