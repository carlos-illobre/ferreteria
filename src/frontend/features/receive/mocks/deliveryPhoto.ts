import { erpaDeliveryNote } from "./erpaDeliveryNote";

// What the photo of ERPA's delivery note shows (docs/ux/maqueta/desktop/receive paperHtml): the
// simulated photo until the real camera exists. Its lines are the paper's, not the corrected ones.
export const deliveryPhoto = {
  company: "ERPA S.A.",
  tagline: "Distribuidora de ferretería",
  letter: "R",
  kind: "REMITO",
  number: erpaDeliveryNote.number,
  date: "09/12/2026",
  facts: ["Cliente: Ferrebress", "Pedido: P-0042", "Cond.: Cta. cte.", "Bultos: 3"],
  lines: erpaDeliveryNote.lines.map(({ quantity, readText, price }) => ({ quantity, readText, price })),
  signedBy: "Usuario",
  page: "Hoja 1 de 1",
  takenAt: erpaDeliveryNote.takenAt,
};

export type DeliveryPhoto = typeof deliveryPhoto;
