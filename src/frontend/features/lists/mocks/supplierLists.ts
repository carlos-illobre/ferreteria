// CU-04
// The three suppliers of the samples, ERPA just imported and IXNOVA by a parser asked for its new
// format (RF-LP-04); two files wait for a parser: one asked today, one the new parser did not recognise.
import type { SupplierList } from "@shared/lists/types";

export const supplierLists: SupplierList[] = [
  {
    supplier: "ERPA",
    file: "Lista ERPA diciembre.xlsx",
    importedAt: "Hoy, 09:12",
    productCount: 729,
    offerCount: 4,
    vat: { label: "Sin IVA", source: "lo dice la planilla" },
    state: "new",
    sheetId: "erpa",
    fileUrl: "/api/files/erpa-diciembre.xlsx",
  },
  {
    supplier: "3GE",
    file: "3GE_precios_1225.xlsx",
    importedAt: "02/12",
    productCount: 2167,
    offerCount: 0,
    vat: { label: "Sin IVA", source: "dato del proveedor" },
    state: "current",
    sheetId: "3ge",
    fileUrl: "/api/files/3ge-1225.xlsx",
  },
  {
    supplier: "IXNOVA",
    file: "IXNOVA lista 48.xlsx",
    importedAt: "25/11",
    productCount: 4109,
    offerCount: 2,
    vat: { label: "Sin IVA", source: "respondido al importar" },
    state: "current",
    sheetId: "ixnova",
    fileUrl: "/api/files/ixnova-48.xlsx",
    parserRequest: { on: "24/11", state: "imported" },
  },
  {
    supplier: null,
    file: "lista-precios-dic.xlsx",
    importedAt: "Hoy, 09:15",
    productCount: 0,
    offerCount: 0,
    vat: null,
    state: "pending",
    sheetId: "precios-dic",
    fileUrl: "/api/files/precios-dic.xlsx",
    parserRequest: { on: "11/12", state: "waiting" },
  },
  {
    supplier: null,
    file: "Precios Bulonera Oeste.xls",
    importedAt: "07/12",
    productCount: 0,
    offerCount: 0,
    vat: null,
    state: "pending",
    sheetId: "bulonera-oeste",
    fileUrl: "/api/files/bulonera-oeste.xls",
    parserRequest: { on: "07/12", state: "notRecognized" },
  },
];

// The first list imported on an empty screen (lineamientos «Planillas»).
export const firstList: SupplierList = {
  supplier: "3GE",
  file: "Lista 3GE diciembre.xlsx",
  importedAt: "Hoy, 10:05",
  productCount: 2180,
  offerCount: 0,
  vat: { label: "Sin IVA", source: "lo dice la planilla" },
  state: "new",
  sheetId: "3ge",
  fileUrl: "/api/files/3ge-diciembre.xlsx",
};
