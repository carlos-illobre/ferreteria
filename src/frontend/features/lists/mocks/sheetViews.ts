// CU-27: the invented sheets that Planillas opens in mocks mode, by their id: one of each shape a supplier may send.
import type { SheetTab, SheetViewData } from "@shared/lists/sheetTypes";
import { blocksSheet } from "./sheets/blocksSheet";
import { erpaSheet } from "./sheets/erpaSheet";
import { ixnovaSheet } from "./sheets/ixnovaSheet";
import { pendingSheet } from "./sheets/pendingSheet";

type View = Omit<SheetViewData, "tabs"> & { tabs: () => SheetTab[] };

const pending = { supplier: null, tabs: pendingSheet };

export const sheetViews: Record<string, View> = {
  erpa: { supplier: "ERPA", file: "Lista ERPA diciembre.xlsx", when: "Hoy, 09:12", tabs: erpaSheet },
  "3ge": {
    supplier: "3GE",
    file: "3GE_precios_1225.xlsx",
    when: "02/12",
    tabs: () => blocksSheet("3GE (planilla inventada)"),
  },
  ixnova: { supplier: "IXNOVA", file: "IXNOVA lista 48.xlsx", when: "25/11", tabs: ixnovaSheet },
  // Not in Planillas: only its shape.
  herrajes: {
    supplier: "Herrajes Ejemplo",
    file: "herrajes lista 31.xls",
    when: "09/12",
    tabs: () => blocksSheet("HERRAJES EJEMPLO"),
  },
  "precios-dic": { ...pending, file: "lista-precios-dic.xlsx", when: "Hoy, 09:15" },
  "bulonera-oeste": { ...pending, file: "Precios Bulonera Oeste.xls", when: "07/12" },
};
