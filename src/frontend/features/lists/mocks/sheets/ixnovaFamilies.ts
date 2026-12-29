// CU-27: the invented products of the biggest mock sheet, by group; four of them are products of the mocks.
export type Family = [group: string, brand: string, names: string[], sizes: string[], pack: string];
export const families: Family[] = [
  [
    "01 - ADHESIVOS Y SELLADORES",
    "FIXNOVA",
    [
      "CEMENTO DE CONTACTO FIXNOVA",
      "ADHESIVO VINILICO FIXNOVA",
      "SELLADOR POLIURETANO FIXNOVA",
      "ADHESIVO EPOXI FIXNOVA",
      "SELLADOR ACRILICO FIXNOVA",
    ],
    [
      "250 CC. (Dcto. 10 x 6 Unds.)",
      "500 CC. (Dcto. 10 x 4 Unds.)",
      "1000 CC. (Dcto. 10 x 3 Unds.)",
      "4 LTS.",
      "18 LTS.",
    ],
    "u.",
  ],
  [
    "02 - SILICONAS",
    "FIXNOVA",
    [
      "SILICONA ACETICA FIXNOVA A300 280 ML.",
      "SILICONA NEUTRA FIXNOVA N500 280 ML.",
      "SILICONA ALTA TEMPERATURA FIXNOVA 85 GRS.",
    ],
    ["TRANSPARENTE", "BLANCA", "NEGRA", "GRIS"],
    "u.",
  ],
  [
    "03 - ABRASIVOS",
    "NORTON",
    [
      "DISCO DE CORTE NORTON 115 x 1 MM",
      "DISCO DE CORTE NORTON 180 x 1,6 MM",
      "DISCO FLAP NORTON 115 MM",
      "LIJA AL AGUA NORTON",
    ],
    ["METAL", "INOX", "GRANO 60", "GRANO 80", "GRANO 120", "GRANO 220"],
    "x 10",
  ],
  [
    "04 - TORNILLERIA",
    "TEL",
    [
      "TORNILLO AUTOPERFORANTE PUNTA MECHA",
      "TORNILLO AUTOPERFORANTE PUNTA AGUJA",
      "TIRAFONDO CABEZA HEXAGONAL",
      "TARUGO DE NYLON CON TOPE",
      "BULON CABEZA HEXAGONAL G2",
    ],
    ['8 x 1/2"', '8 x 3/4"', '8 x 1"', '10 x 1 1/2"', '10 x 2"', '12 x 2 1/2"', '14 x 3"'],
    "x 1000",
  ],
  [
    "05 - HERRAMIENTAS MANUALES",
    "RHEIN",
    [
      "LLAVE COMBINADA RHEIN CR-V",
      "DESTORNILLADOR RHEIN PHILLIPS",
      "PINZA UNIVERSAL RHEIN",
      "MARTILLO GALPONERO RHEIN",
      "CINTA METRICA RHEIN",
    ],
    ["6 MM", "8 MM", "10 MM", "13 MM", "17 MM", "19 MM", "22 MM"],
    "u.",
  ],
  [
    "06 - ELECTRICIDAD",
    "KALOP",
    [
      "TOMACORRIENTE DOBLE KALOP LINEA CIVIL",
      "INTERRUPTOR DE UN PUNTO KALOP",
      "FICHA MACHO KALOP 10 A",
      "PROLONGADOR KALOP CON 4 TOMAS",
    ],
    ["BLANCO", "MARFIL", "GRIS", "NEGRO"],
    "x 5",
  ],
];
export const knownProducts: Record<string, [code: string, name: string, price: number, id: string]> = {
  "0-0-0": ["0020250/1", "CEMENTO DE CONTACTO FIXNOVA 250 CC. (Dcto. 10 x 6 Unds.)", 2759.44, "p1"],
  "1-0-0": ["0010280/1", "SILICONA ACETICA FIXNOVA A300 280 ML. TRANSPARENTE", 4980.5, "p6"],
  "2-0-0": ["00NDC115", "DISCO DE CORTE NORTON 115 x 1 MM METAL", 1387.2, "p5"],
  "3-0-0": ["00TA812", 'TORNILLO AUTOPERFORANTE PUNTA MECHA 8 x 1/2"', 21.4, "p8"],
};
