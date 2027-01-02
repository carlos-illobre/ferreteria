// CU-05: ERPA's invented list: one sheet, one product per row, texts padded with spaces, prices with four decimals, a
// suggested price and an EAN. All its products, codes and prices are made up.
import { internalBarcode, noise, rounded, sheetOf } from "./invented.mjs";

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

// Code, brand, pack, container, presentation, group, description, price; then, if it is not invented, its barcode. The
// rare rows come first. pad: a text filled with spaces, as the supplier's system exports it.
const pad = (text, size = 50) => text.padEnd(size);
const combos = "Pinzas y Alicates - Linea 900";
const rare = [
  [
    "KIT OPT 1",
    "SUPRABOND",
    pad(""),
    pad("BLISTER"),
    pad("Pasta 35 g"),
    "Kits",
    "KIT PULIDOR DE FAROS",
    28417.3391,
  ],
  // The control example; this one and the wrench are also products of the app's invented data.
  [
    "ADH TR PR 100 E",
    "SUPRABOND",
    "12",
    "ESTUCHE",
    "100 ml",
    "Adhesivo de contacto",
    "ADHESIVO DE CONTACTO SUPRABOND TRANSPARENTE PRECISIÓN 100 ML ESTUCHE",
    7250.4183,
  ],
  [
    "LLV AJ P6",
    "BULIT",
    pad("6 blisters"),
    pad("Blister"),
    pad("6  PULGADAS"),
    "Llaves ajustables",
    'LLAVE AJUSTABLE PROFESIONAL 6" SERIE 700 CR-V',
    9874.5512,
  ],
  // Without a description: its group names it.
  ["SIE X6 12", "BULIT", pad("6"), pad(""), pad('12"'), "Sierras", "", 13105.2264],
  [
    "EPX L 1",
    "SUPRABOND",
    null,
    "POTES",
    "1 kg",
    "Adhesivos epoxi",
    "EPOXI METAL - JUEGO LATAS 1kg",
    43118.907,
  ],
  ["CDO AL 50", "BULIT", null, "BLISTER + BOLSA", " 50 mm ", "Candados", "CANDADO REFORZADO 50MM", 8713.2046],
  ["CUT CH 3", "BULIT", "36", pad("BLISTER"), null, "Cutters", "Cutter Chico Linea 300", 2518.0337],
  [
    "INF PIE 1",
    "BULIT",
    "1",
    pad("Caja"),
    null,
    pad("Infladores", 39),
    "INFLADOR DE PIE CON MANOMETRO",
    21077.61,
  ],
  ["ENG MAR 1", "BULIT", null, "BLISTER", null, "Engrampadoras", "ENGRAMPADORA TIPO MARTILLO", 34388.1925],
  [
    "PEL TIJ 6",
    "BULIT",
    pad("21 uniidades"),
    pad("Blister"),
    null,
    "Pinzas",
    "PELACABLES TIJERA 7”",
    12711.48,
  ],
  [
    "ADH TIRA 25",
    "SUPRABOND",
    pad("10 tiras x 5u."),
    pad("TIRA"),
    pad("25 ml"),
    "Adhesivo de contacto",
    "Adhesivo de contacto tira 25 ML",
    2733.1809,
  ],
  // Without a barcode, nor a pack.
  [
    "COM EX CDO 1",
    "BULIT",
    pad(""),
    pad(""),
    pad(""),
    "Candados",
    "COMBO EXHIB. CANDADOS SURTIDOS",
    540233.1876,
    pad("", 13),
  ],
  [
    "COM EX PZA 1",
    "BULIT",
    null,
    null,
    "COMBO",
    pad(combos, 200),
    "COMBO PINZAS CON EXHIBIDOR",
    158204.663,
    null,
  ],
  ["COM EX SUR 1", "BULIT", null, null, null, pad(combos, 200), "COMBO SURTIDO DE PIE", 602481.95, null],
];

// Code, brand, group, description, sizes, unit.
const families = [
  ["ADC", "SUPRABOND", "Adhesivo de contacto", "ADHESIVO DE CONTACTO", [25, 50, 250, 500, 1000], "ml"],
  ["ADV", "SUPRABOND", "Adhesivo vinilico", "Adhesivo vinilico para madera", [60, 120, 250, 500, 1000], "g"],
  ["SIL", "SUPRABOND", "Siliconas", "SILICONA ACÉTICA TRANSPARENTE", [50, 85, 280, 300], "ml"],
  ["SEL", "SUPRABOND", "Selladores", "Sellador acrilico pintable", [280, 400, 600], "ml"],
  ["CDF", "SUPRABOND", "Cintas", "CINTA DOBLE FAZ ESPUMA", [12, 18, 24, 36, 48], "mm"],
  ["CEN", "NORVALE", "Cintas", "Cinta de enmascarar", [12, 18, 24, 36, 48], "mm"],
  ["LIJ", "NORVALE", "Abrasivos", "LIJA AL AGUA GRANO", [60, 80, 100, 120, 150, 180, 220, 320], ""],
  ["DSC", "NORVALE", "Abrasivos", "Disco de corte metal", [115, 125, 180, 230], "mm"],
  ["SCP", "BULIT", "Sierras", "SIERRA COPA BIMETAL", [19, 22, 25, 32, 38, 44, 51, 64, 76], "mm"],
  ["MEC", "BULIT", "Mechas", "Mecha acero rapido", [2, 3, 4, 5, 6, 8, 10, 12, 13], "mm"],
  ["DES", "BULIT", "Destornilladores", "DESTORNILLADOR PHILLIPS", [75, 100, 125, 150, 200], "mm"],
  ["LLC", "BULIT", "Llaves combinadas", "Llave combinada Cr-V", [8, 10, 11, 12, 13, 14, 17, 19, 22], "mm"],
  ["MAR", "BULIT", "Martillos", "MARTILLO GALPONERO", [16, 20, 25, 29], "mm"],
  ["NIV", "BULIT", "Niveles", "Nivel de aluminio", [30, 40, 60, 80, 100], "cm"],
  ["PZA", "BULIT", "Pinzas", "PINZA UNIVERSAL AISLADA", [6, 7, 8, 9], "pulgadas"],
];
const packs = [
  "24 blisters",
  "12 unidades",
  "6",
  "12 UN",
  "10 tiras x 5 unidades",
  "5 Estuches",
  "36 unidades",
];
const containers = ["BLISTER", "Blister", "CAJA", "Estuche", "Bolsa"];

const familyRows = families.flatMap(([code, brand, group, name, sizes, unit], f) =>
  sizes.map((size, i) => {
    const seed = f * 20 + i;
    const sized = `${size} ${unit}`.trim();
    const facts = [pad(packs[seed % 7]), pad(containers[seed % 5]), pad(sized), group, `${name} ${sized}`];
    return [`${code} ${size} ${"BCE"[seed % 3]}`, brand, ...facts, rounded(900 + noise(seed) * 38000, 4)];
  }),
);

const rowOf = ([code, brand, pack, container, presentation, group, name, price, barcode], at) => [
  "1",
  "comercio",
  code,
  brand,
  pack,
  container,
  presentation,
  group,
  pad(name, 100),
  price,
  rounded(price * 1.609, 2),
  rounded(price * 2.12, 2),
  barcode === undefined ? internalBarcode(40_100 + at * 37) : barcode,
];

export const erpaList = () => ({ Principal: sheetOf([head, ...[...rare, ...familyRows].map(rowOf)], {}) });
