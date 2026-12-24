// Dev gallery: the columns and cards of the board sample.
import type { BoardColumn, BoardMoveResult } from "@modules/ui-kit/client/ui/index";

// The orders board: its columns and cards.
export type SampleCol = "sug" | "draft" | "sent" | "partial" | "done" | "cancel";

export interface SampleOrder {
  id: string;
  sup: string;
  col: SampleCol;
  date: string;
  exp: string;
  n: number;
  total: number;
  isLate?: boolean;
  lines?: [string, string][];
}

export const sampleOrders: SampleOrder[] = [
  {
    id: "S-ERPA",
    sup: "ERPA",
    col: "sug",
    date: "",
    exp: "",
    n: 4,
    total: 61200,
    lines: [
      ["Suprabond transparente 100 ml", "faltan 12"],
      ["Destornillador Phillips #2", "faltan 5"],
    ],
  },
  {
    id: "S-IXNOVA",
    sup: "IXNOVA",
    col: "sug",
    date: "",
    exp: "",
    n: 4,
    total: 35600,
    lines: [["Disco de corte Norton 115 mm", "faltan 25"]],
  },
  {
    id: "S-3GE",
    sup: "3GE",
    col: "sug",
    date: "",
    exp: "",
    n: 3,
    total: 28900,
    lines: [["Cable unipolar 2,5 mm² celeste", "faltan 100 m"]],
  },
  { id: "P-0042", sup: "ERPA", col: "partial", date: "03/12", exp: "Falta 1 llave", n: 5, total: 301452 },
  { id: "P-0044", sup: "ERPA", col: "draft", date: "Hoy", exp: "Sin enviar", n: 5, total: 213047 },
  { id: "P-0039", sup: "IXNOVA", col: "done", date: "28/11", exp: "Recibido el 02/12", n: 31, total: 402100 },
  { id: "P-0038", sup: "3GE", col: "done", date: "21/11", exp: "Recibido el 26/11", n: 12, total: 158700 },
  { id: "P-0040", sup: "ERPA", col: "cancel", date: "01/12", exp: "Cancelado el 02/12", n: 4, total: 61200 },
  {
    id: "P-0041",
    sup: "3GE",
    col: "sent",
    date: "05/12",
    exp: "Llegaba el 09/12",
    isLate: true,
    n: 18,
    total: 214300,
  },
  { id: "P-0043", sup: "IXNOVA", col: "sent", date: "08/12", exp: "Llega el 12/12", n: 27, total: 296648 },
];

export const sampleColumns: BoardColumn<SampleCol>[] = [
  {
    id: "sug",
    title: "Para pedir",
    icon: "clipboard-list",
    tone: "action",
    help: "Los productos que bajaron de su stock mínimo, agrupados por proveedor.",
  },
  { id: "draft", title: "Borrador", icon: "pen-line" },
  {
    id: "sent",
    title: "Enviado",
    icon: "truck",
    help: "Lo que ya se le pidió al proveedor. Los atrasados van primero, en rojo.",
  },
  { id: "partial", title: "Recibido parcial", shortTitle: "Parcial", icon: "package-minus", tone: "urgent" },
  { id: "done", title: "Recibido", icon: "package-check", tone: "success", isFoldable: true, isFolded: true },
  { id: "cancel", title: "Cancelado", icon: "circle-x", tone: "muted", isFoldable: true, isFolded: true },
];

const next: Partial<Record<SampleCol, SampleCol[]>> = {
  sug: ["draft"],
  draft: ["sent", "cancel"],
  sent: ["partial", "done", "cancel"],
  partial: ["done", "cancel"],
};
export const sampleTargets = (o: SampleOrder): SampleCol[] => next[o.col] ?? [];

const subs: Record<SampleCol, string> = {
  sug: "",
  draft: "Se suman al pedido del proveedor",
  sent: "Elegís cuándo llega",
  partial: "Con la foto del remito",
  done: "Con la foto del remito",
  cancel: "Se puede deshacer",
};
export const sampleSub = (_: SampleOrder, to: SampleCol): string => subs[to];

type Apply = (change: (orders: SampleOrder[]) => SampleOrder[]) => void;

// Para pedir → Borrador: into the supplier's draft when there is one, else a new draft.
const toDraft = (orders: SampleOrder[], sug: SampleOrder, apply: Apply): BoardMoveResult => {
  const draft = orders.find((o) => o.col === "draft" && o.sup === sug.sup);
  if (draft) {
    apply((all) =>
      all
        .filter((o) => o !== sug)
        .map((o) => (o === draft ? { ...o, n: o.n + sug.n, total: o.total + sug.total } : o)),
    );
    return { into: draft.id };
  }
  const made: SampleOrder = {
    id: `P-00${45 + orders.length}`,
    sup: sug.sup,
    col: "draft",
    date: "Hoy",
    exp: "Sin enviar",
    n: sug.n,
    total: sug.total,
  };
  apply((all) => [made, ...all.filter((o) => o !== sug)]);
  return { as: made.id };
};

const movedTo = (order: SampleOrder, to: SampleCol): SampleOrder => ({
  ...order,
  col: to,
  isLate: false,
  exp: to === "sent" ? "Llega el 14/12" : order.exp,
});

const later = (ms: number, then: () => boolean): Promise<BoardMoveResult> =>
  new Promise((resolve) => setTimeout(() => resolve(then()), ms));

// The sample's rules: «Recibido» is asked first and refused (the screen would open the delivery note);
// «Recibido parcial» is accepted after a moment; the rest at once.
export const sampleMove =
  (orders: SampleOrder[], apply: Apply) =>
  (id: string, to: SampleCol): BoardMoveResult | Promise<BoardMoveResult> => {
    const order = orders.find((o) => o.id === id);
    if (!order) return false;
    if (order.col === "sug") return toDraft(orders, order, apply);
    if (to === "done") return later(600, () => false);
    const change = (all: SampleOrder[]): SampleOrder[] => [
      movedTo(order, to),
      ...all.filter((o) => o.id !== id),
    ];
    if (to === "partial") return later(500, () => (apply(change), true));
    apply(change);
    return true;
  };
