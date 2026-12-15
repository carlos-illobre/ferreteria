import type { ImportSummary } from "@shared/lists/types";

// docs/ux/maqueta lists.html summaryHtml: what ERPA's list of today changed.
export const lastImport: ImportSummary = {
  supplier: "ERPA",
  when: "hoy",
  newCount: 12,
  changedCount: 693,
  upCount: 684,
  goneCount: 5,
  unreadCount: 3,
  averageChange: 4.8,
  topRises: [
    { name: 'Llave ajustable 6" serie 700 Cr-V Bulit', code: "PZA AJ P6", before: 8990, now: 9420 },
    { name: "Adhesivo Suprabond transparente 100 ml", code: "SBD TR PR 100 E", before: 6980, now: 7400 },
    { name: 'Pinza universal 8" mango bimaterial', code: "PZA UN 8", before: 12400, now: 13150 },
    { name: "Destornillador Phillips PH2 x 150 mm", code: "DST PH2 150", before: 3210, now: 3380 },
  ],
};
