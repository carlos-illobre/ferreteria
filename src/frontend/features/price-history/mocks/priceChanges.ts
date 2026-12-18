// CU-04 RF-LP-07 mocks: a few price changes of each import.
import type { PriceChange } from "@shared/lists/types";

// A few changes of each import (the real ones have hundreds).
// Codes of the products in the mocks open their screen.
const products: Record<string, string> = {
  "PZA AJ P6": "p3",
  "SBD TR PR 100 E": "p4",
  "3MELAIUH0464": "p2",
  CBUN25CE: "p7",
  "0020250/1": "p1",
  "0010280/1": "p6",
  "00NDC115": "p5",
  "00TA812": "p8",
};

type Row = [name: string, code: string, before: number | null, now: number | null];

const change = ([name, code, before, now]: Row): PriceChange => {
  const productId = products[code];
  return productId ? { name, code, before, now, productId } : { name, code, before, now };
};

const rows: Record<string, Row[]> = {
  e12: [
    ['Llave ajustable 6" serie 700 Cr-V Bulit', "PZA AJ P6", 8990, 9420],
    ['Pinza universal 8" mango bimaterial', "PZA UN 8", 12400, 13150],
    ["Adhesivo Suprabond transparente 100 ml", "SBD TR PR 100 E", 6980, 7400],
    ["Destornillador Phillips PH2 x 150 mm", "DST PH2 150", 3210, 3380],
    ["Cinta aisladora 3M Temflex 1550 azul 20 m", "3MELAIUH0464", 2098, 2198],
    ["Mecha acero rápido 6 mm Bulit", "MCH HSS 6", 1850, 1790],
    ["Cinta métrica 5 m x 19 mm", "CMT 5 19", 4420, 4310],
    ["Cinta aisladora 3M Temflex 1550 negra 20 m", "3MELAIUH0465", null, 2198],
    ["Llave combinada 13 mm Cr-V", "LLC 13", null, 5240],
    ['Llave francesa 10" cromada', "LLF 10", 15200, null],
  ],
  e11: [
    ['Llave ajustable 6" serie 700 Cr-V Bulit', "PZA AJ P6", 8100, 8990],
    ['Pinza universal 8" mango bimaterial', "PZA UN 8", 11650, 12400],
    ["Mecha acero rápido 6 mm Bulit", "MCH HSS 6", 1910, 1850],
    ["Destornillador Phillips PH2 x 150 mm", "DST PH2 150", null, 3210],
    ["Sierra copa 32 mm bimetal", "SCP 32", 6650, null],
  ],
  e10: [
    ['Llave ajustable 6" serie 700 Cr-V Bulit', "PZA AJ P6", 7550, 8100],
    ['Pinza universal 8" mango bimaterial', "PZA UN 8", 10900, 11650],
    ["Cinta métrica 5 m x 19 mm", "CMT 5 19", null, 4180],
    ["Nivel de aluminio 40 cm", "NVL 40", 5980, null],
  ],
  g12: [
    ["Cable unipolar 2,5 mm² celeste (por metro)", "CBUN25CE", 862, 890],
    ["Cable unipolar 1,5 mm² marrón (por metro)", "CBUN15MA", 598, 615],
    ["Toma doble con tierra blanco", "TMD TT BL", 2740, 2690],
    ["Térmica bipolar 2 x 25 A", "TRM 2 25", null, 9870],
    ["Portalámparas de baquelita", "PLB", 690, null],
  ],
  g11: [
    ["Cable unipolar 2,5 mm² celeste (por metro)", "CBUN25CE", 829, 862],
    ["Toma doble con tierra blanco", "TMD TT BL", 2655, 2740],
    ["Disyuntor 2 x 40 A 30 mA", "DSY 2 40", null, 31500],
  ],
  i11: [
    ["Cemento de contacto Fixnova 250 cc", "0020250/1", 2630, 2759],
    ["Silicona acética Fixnova A300 280 ml", "0010280/1", 2985, 3137],
    ["Disco de corte Norton 115 x 1 mm", "00NDC115", 1355, 1421],
    ['Tornillo autoperforante 8 x 1/2" (unidad)', "00TA812", 41, null],
    ["Masilla para madera 250 g cedro", "0030250/4", null, 3480],
  ],
  i10: [
    ["Cemento de contacto Fixnova 250 cc", "0020250/1", 2500, 2630],
    ["Disco de corte Norton 115 x 1 mm", "00NDC115", 1290, 1355],
    ["Silicona neutra Fixnova 280 ml", "0010281/1", 3320, 3290],
  ],
};

export const priceChanges: Record<string, PriceChange[]> = Object.fromEntries(
  Object.entries(rows).map(([id, each]) => [id, each.map(change)]),
);
