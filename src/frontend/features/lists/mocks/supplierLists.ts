import type { SupplierList } from "@shared/lists/types";

// The three suppliers of the samples, ERPA just imported.
export const supplierLists: SupplierList[] = [
  {
    supplier: "ERPA",
    file: "Lista ERPA diciembre.xlsx",
    importedAt: "Hoy, 09:12",
    productCount: 729,
    offerCount: 4,
    vat: { label: "Sin IVA", source: "lo dice la planilla" },
    state: "new",
  },
  {
    supplier: "3GE",
    file: "3GE_precios_1225.xlsx",
    importedAt: "02/12",
    productCount: 2167,
    offerCount: 0,
    vat: { label: "Sin IVA", source: "dato del proveedor" },
    state: "current",
  },
  {
    supplier: "IXNOVA",
    file: "IXNOVA lista 48.xlsx",
    importedAt: "25/11",
    productCount: 4109,
    offerCount: 2,
    vat: { label: "Sin IVA", source: "respondido al importar" },
    state: "current",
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
};
