// The invented products of the common data (plan B2), as the screens' mocks know them: amounts in pesos,
// stock in its unit and null while never counted (RF-IN-02).
import type { SaleUnit } from "@shared/sell/types";
import { commonIds } from "./commonIds";

export interface SeedProduct {
  id: string;
  supplierId: string;
  code: string;
  name: string;
  brand: string;
  presentation: string;
  listPrice: number;
  unit: SaleUnit | null;
  stock: number | null;
  barcode: string | null;
  unitsPerPack: number | null;
}

const { suppliers, products } = commonIds;
const none = { unit: null, barcode: null, unitsPerPack: null };

export const commonProducts: SeedProduct[] = [
  {
    ...none,
    id: products.contactCement,
    supplierId: suppliers.ixnova,
    code: "0020250/1",
    name: "Cemento de contacto Fixnova 250 cc",
    brand: "Fixnova",
    presentation: "Lata 250 cc",
    listPrice: 2759.44,
    stock: 7,
    barcode: "7798234563857",
  },
  {
    ...none,
    id: products.tape,
    supplierId: suppliers.erpa,
    code: "3MELAIUH0464",
    name: "Cinta aisladora 3M Temflex 1550 azul 20 m",
    brand: "3M",
    presentation: "Rollo 20 m",
    listPrice: 2198.25,
    stock: null,
  },
  {
    ...none,
    id: products.wrench,
    supplierId: suppliers.erpa,
    code: "PZA AJ P6",
    name: 'Llave ajustable profesional 6" serie 700 Cr-V',
    brand: "Bulit",
    presentation: "Blister",
    listPrice: 9420.1,
    stock: 3,
    barcode: "7798456777991",
  },
  {
    ...none,
    id: products.superglue,
    supplierId: suppliers.erpa,
    code: "SBD TR PR 100 E",
    name: "Adhesivo de contacto Suprabond transparente 100 ml",
    brand: "Suprabond",
    presentation: "Estuche 100 ml",
    listPrice: 7399.9,
    stock: 0,
    barcode: "7798567885068",
  },
  {
    ...none,
    id: products.cuttingDisc,
    supplierId: suppliers.ixnova,
    code: "00NDC115",
    name: "Disco de corte Norton 115 x 1 mm metal",
    brand: "Norton",
    presentation: "Unidad",
    listPrice: 1420.55,
    stock: null,
    barcode: "7798678992135",
  },
  {
    ...none,
    id: products.silicone,
    supplierId: suppliers.ixnova,
    code: "0010280/1",
    name: "Silicona acética Fixnova A300 280 ml transparente",
    brand: "Fixnova",
    presentation: "Cartucho 280 ml",
    listPrice: 3136.6,
    stock: 12,
    barcode: "7798790099202",
  },
  {
    ...none,
    id: products.cable,
    supplierId: suppliers.threeGe,
    code: "CBUN25CE",
    name: "Cable unipolar 2,5 mm² celeste",
    brand: "Genérico",
    presentation: "Por metro",
    listPrice: 890,
    unit: "m",
    stock: 85.5,
    barcode: "7798901106279",
  },
  {
    ...none,
    id: products.screw,
    supplierId: suppliers.ixnova,
    code: "00TA812",
    name: 'Tornillo autoperforante 8 x 1/2" punta mecha',
    brand: "TEL",
    presentation: "Unidad (caja x 100)",
    listPrice: 41.3,
    stock: null,
    barcode: "7798012213346",
    unitsPerPack: 100,
  },
];
