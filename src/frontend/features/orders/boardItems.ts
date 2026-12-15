import { sumBy } from "@shared/arrays/sumBy";
import type { OrderStatus, SupplierSuggestions } from "@shared/orders/types";
import type { OrderRow } from "./createOrders";

// The board's columns: «Para pedir» and then each state of an order (docs/ux/maqueta orders.html COLS).
export type BoardCol = "sug" | OrderStatus;

export type BoardItem =
  | { kind: "sug"; id: string; group: SupplierSuggestions; total: number }
  | { kind: "order"; id: string; row: OrderRow };

export const suggestionsTotal = ({ products }: SupplierSuggestions): number =>
  sumBy(products, ({ listPrice, missing }) => listPrice * missing);

export const suggestionId = (supplier: string): string => `S-${supplier}`;

export const columnOf = (item: BoardItem): BoardCol => (item.kind === "sug" ? "sug" : item.row.order.status);

export const totalOf = (item: BoardItem): number => (item.kind === "sug" ? item.total : item.row.net);

// The suggestions first, then the orders as they are; the sent ones last with the late ones on top
// (docs/ux/maqueta orders.html items()).
export const boardItems = (groups: SupplierSuggestions[], rows: OrderRow[]): BoardItem[] => {
  const isSent = ({ order }: OrderRow): boolean => order.status === "sent";
  const sent = rows.filter(isSent).sort((a, b) => Number(b.isLate) - Number(a.isLate));
  return [
    ...groups.map((group): BoardItem => {
      const id = suggestionId(group.supplier);
      return { kind: "sug", id, group, total: suggestionsTotal(group) };
    }),
    ...[...rows.filter((row) => !isSent(row)), ...sent].map((row): BoardItem => ({
      kind: "order",
      id: row.order.id,
      row,
    })),
  ];
};

const next: Partial<Record<BoardCol, BoardCol[]>> = {
  sug: ["draft"],
  draft: ["sent", "cancelled"],
  sent: ["partial", "received", "cancelled"],
  partial: ["received", "cancelled"],
};

export const targetsOf = (item: BoardItem): BoardCol[] => next[columnOf(item)] ?? [];

const subs: Record<BoardCol, (supplier: string) => string> = {
  sug: () => "",
  draft: (supplier) => `Se suman al pedido de ${supplier}`,
  sent: () => "Elegís cuándo llega",
  partial: () => "Con la foto del remito",
  received: () => "Con la foto del remito",
  cancelled: () => "Se puede deshacer",
};

const supplierOf = (item: BoardItem): string =>
  item.kind === "sug" ? item.group.supplier : item.row.order.supplier;

export const moveSub = (item: BoardItem, to: BoardCol): string => subs[to](supplierOf(item));

export const moveTip = (item: BoardItem, to: BoardCol): string =>
  to === "draft" ? `Suma estos productos al borrador de ${supplierOf(item)}` : "";
