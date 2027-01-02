// CU-05: IXNOVA's invented list: an invented letterhead, the header on row 8, a row per group, the price of the pack and of
// the unit, two VAT rates, discounts written in the description, and two more sheets: what changed and the offers. All
// its products, codes and prices are made up.
import { noise, rounded, sheetOf } from "./invented.mjs";

const letterhead = (title) => [
  ["IXNOVA (planilla inventada)"],
  [title],
  ["Av. Inventada 1234, Ciudad de Ejemplo"],
  ["WhatsApp: +54 9 00 0000-0000  ·  Lun a Vie de 08:00 a 16:00 hs  ·  ventas@ejemplo.com"],
  ["Encontrá todos estos productos en www.ejemplo.com"],
  ["Precios netos, SIN IVA. Vigentes a la fecha de emisión."],
  [],
];
const head = ["Marca", "Cod Articulo", "Descripción", "Precio IXNOVA", "Precio Unitario", "IVA"];
const pesos = '"$"\\ #,##0.00';

// A product: brand, code, description, price of the pack, units of the pack and, if it is not 21 %, its VAT rate.
const sized = (brand, name, [from, units = 1], sizes) =>
  sizes.map(([code, size], at) => {
    const unit = from * (0.6 + noise(from + at) * 1.4);
    return [brand, code, `${name}${size}`, rounded(unit * units, 2), units];
  });
const groups = {
  "01- FIXNOVA ADH. Y SELLADORES": [
    [
      "FIXNOVA ADHESIVOS",
      "0096250/1",
      "CEMENTO DE CONTACTO FIXNOVA -  250 CC. (Dcto. 10 x 6 Unds.)",
      2815.2,
      1,
    ],
    [
      "FIXNOVA ADHESIVOS",
      "0096500/1",
      "CEMENTO DE CONTACTO FIXNOVA -  500 CC. (Dcto. 10 x 4 Unds.)",
      5033.47,
      1,
    ],
    [
      "FIXNOVA ADHESIVOS",
      "0097310/2",
      "SELLADOR DE POLIURETANO FIXNOVA GRIS 300ML (DCTO X 12-24U)",
      7946.15,
      1,
    ],
    ["FIXNOVA SELLADORES", "0080280/1", "SILICONA FIXNOVA A300 ACETICA 280 ML. TRANSPARENTE", 3180.5, 1],
    [
      "FIXNOVA SELLADORES",
      "0080280/2",
      "SILICONA FIXNOVA A300 ACETICA 280 ML. BLANCA (DCTO. 10 X 12 UNDS )",
      3180.5,
      1,
    ],
  ],
  "06- HERRAMIENTAS IX": [
    // Six for a price that is not six times the rounded unit.
    ["IX HERRAMIENTAS", "00CVM001", "CULTIVADOR DE MANO", 8415.22, 6],
    ["IX HERRAMIENTAS", "00CRP001", "CARRO PLEGABLE C/ BASE", 118340.75, 1, "10,5%"],
    ["IX HERRAMIENTAS", "00CMM001", "CAMILLA DE MECANICO C/ LUZ LED", 86215.4, 1, "10,5%"],
    ...sized(
      "IX HERRAMIENTAS",
      "ESPATULA MANGO MADERA ",
      [2100],
      [
        ["00EMM/040", "40 MM (Dcto. X 6-12)"],
        ["00EMM/060", "60 MM (Dcto. X 6-12)"],
        ["00EMM/080", "80 MM (Dcto. x3 | 6 Unds.)"],
        ["00EMM/100", "100 MM (Dcto. X 6-12) - IX"],
      ],
    ),
  ],
  "07- FERRETERIA GENERAL": [
    ["CAMPING SUR", "0003GEL0001", "GEL REFRIGERANTE 400 Grs", 1312.4, 1],
    ["CAMPING SUR", "00977-I", "CARTUCHO DESCARTABLE GAS BUTANO 220 Grs", 2304.6, 1, "10,5%"],
    ["CAMPING SUR", "009771", "MECHERO P/CARTUCHO", 7321.18, 1, "10,5%"],
    ["METALURGICA NORVALE", "0085/238", "BISAGRA TIPO ESCALERA 100X25 (x 24 Unid.)", 11214.72, 24],
    ...sized(
      "ABRASUR",
      "DISCO FLAP 115x22 GRANO ",
      [4300],
      [
        ["00FLP040", "040  "],
        ["00FLP060", "060  "],
        ["00FLP080", "080 "],
        ["00FLP120", "120 "],
      ],
    ),
    ...sized(
      "ABRASUR",
      "DISCO FIBRA 115x22 GRANO ",
      [1350, 5],
      [
        ["00118/024", "024 X 5 UNIDADES"],
        ["00118/036", "036 X 5 UNIDADES"],
        ["00118/060", "060 X 5 UNIDADES"],
      ],
    ),
    ...sized(
      "NORVALE",
      "CANDADO BRONCE ",
      [5200],
      [
        ["0070/20", "20 MM"],
        ["0070/30", "30 MM"],
        ["0070/40", "40 MM"],
      ],
    ),
  ],
  "08- BULONERIA GENERAL": [
    ...sized(
      "IX FIJACIONES",
      "TARUGO NYLON ",
      [14, 1000],
      [
        ["00TNY06", "6 MM X 1000"],
        ["00TNY08", "8 MM X 1000"],
        ["00TNY10", "10 MM X 1000"],
      ],
    ),
    ...sized(
      "IX FIJACIONES",
      "BULON CABEZA HEXAGONAL ",
      [210, 100],
      [
        ["00BHX1/4X1", "1/4x1"],
        ["00BHX1/4X1.1/2", "1/4x1.1/2"],
        ["00BHX5/16X2", "5/16x2"],
        ["00BHX3/8X2.1/2", "3/8x2.1/2"],
      ],
    ),
  ],
  "14- AUTOPERFORANTES": [
    // Half a cent per screw: several sizes of the box fit the rounded price of the unit.
    ["IX FIJACIONES", "00MAD6X1.3/4", "MADERA  6x1.3/4 D XX C5000", 98126.35, 5000],
    ["IX FIJACIONES", "00MAD6X5/8", "MADERA  6x5/8 D CAJA 20000", 184305.9, 20_000],
    ...sized(
      "TEL AUTOPERFORANTES",
      "AUTOPERF. PUNTA MECHA ",
      [38, 500],
      [
        ["00APM8X1/2", "8x1/2 CAJA 500"],
        ["00APM8X3/4", "8x3/4 CAJA 500"],
        ["00APM10X1", "10x1 CAJA 500"],
      ],
    ),
  ],
};

const rowOf = ([brand, code, name, price, units, vat = "21%"]) => [
  ...[brand, code, name, price],
  rounded(price / units, 2),
  vat,
];
const products = Object.values(groups).flat().map(rowOf);
const list = [
  ...letterhead("LISTA DE PRECIOS — 14/8/2026"),
  head,
  ...Object.entries(groups).flatMap(([group, rows]) => [[`Grupo : ${group}`], ...rows.map(rowOf)]),
];
const groupRows = list.flatMap((row, at) => (at > 7 && row.length === 1 ? [[at, 5]] : []));
const top = [0, 1, 2, 3, 4, 5].map((row) => [row, 2]);

// What changed since the list before: a summary by brand, and each product.
const changed = products.filter((_, at) => at % 3 === 0);
const changes = [
  ...letterhead("CAMBIOS DE PRECIOS — desde la lista del 9/8/2026"),
  ["Resumen: marcas con modificaciones"],
  ["Marca", "Productos modificados", "Variación promedio", "", "", "", "", ""],
  ...["ABRASUR", "FIXNOVA ADHESIVOS", "IX FIJACIONES"].map((brand, at) => [
    brand,
    changed.filter(([of]) => of === brand).length,
    noise(at + 90) / 5 - 0.05,
  ]),
  [],
  ["Detalle de productos modificados"],
  [...head.slice(0, 3), "P. IXNOVA anterior", "P. IXNOVA nuevo", "Variación", "P. Unitario nuevo", "IVA"],
  ...changed.map(([brand, code, name, price, unit, vat], at) => {
    const before = rounded(price / (0.95 + noise(at + 60) / 5), 2);
    return [brand, code, name, before, price, price / before - 1, unit, vat];
  }),
];

// The offer is for the pack; one of them, from 24 on.
const offerText = (price) =>
  `1 u. o más: $ ${price.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} c/u`;
const offers = [
  ...letterhead("OFERTAS VIGENTES — 14/8/2026"),
  [...head.slice(0, 3), "Precio de lista", "Oferta 1", "Vigente hasta"],
  ...products
    .filter(([, code]) => ["0003GEL0001", "0070/30", "00118/036", "00MAD6X1.3/4", "00TNY08"].includes(code))
    .map(([brand, code, name, price]) => [
      brand,
      code,
      name,
      price,
      offerText(rounded(price * 0.8, 2)),
      "1/9/2026",
    ]),
  [
    ...products.find(([, code]) => code === "0080280/1").slice(0, 4),
    "24 a 9999999 u.: $ 2.415,00 c/u",
    "1/9/2026",
  ],
];

export const ixnovaList = () => ({
  "Lista de precios": sheetOf(list, {
    widths: [32, 18, 100, 16, 16, 8],
    formats: { D: pesos, E: pesos },
    merged: [...top, ...groupRows],
  }),
  "Cambios de precios": sheetOf(changes, {
    widths: [32, 18, 66, 17, 17, 12, 17, 8],
    formats: { C: "\\+0.0%;\\-0.0%", D: pesos, E: pesos, F: '"▲ "\\+0.0%;"▼ "\\-0.0%', G: pesos },
    merged: [...top, [7, 7], [13, 7]],
  }),
  "Ofertas vigentes": sheetOf(offers, {
    widths: [30, 18, 66, 15, 30, 13],
    formats: { D: pesos },
    merged: top,
  }),
});
