import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { devChoice } from "@lib/dev/devChoice";
import type { BoardMoveResult } from "@lib/ui/index";
import type { Order, SupplierSuggestions } from "@shared/orders/types";
import { boardItems, type BoardCol, type BoardItem } from "./boardItems";
import type { OrderRow } from "./createOrders";

// A move that waits for the user (the day it arrives, or going to Recepción): the board waits for it.
export interface AskedMove {
  order: Order;
  anchor: HTMLElement;
  answer: (result: BoardMoveResult) => void;
}

export interface OrderBoard {
  items: ReadonlySignal<BoardItem[]>;
  // «Atrasados»: the others dim.
  isOnlyLate: Signal<boolean>;
  // The column shown on the phone.
  column: Signal<BoardCol>;
  sending: Signal<AskedMove | null>;
  receiving: Signal<AskedMove | null>;
}

const COLUMNS: BoardCol[] = ["sug", "draft", "sent", "partial", "received", "cancelled"];

export const createBoard = (
  suggestions: Signal<SupplierSuggestions[]>,
  rows: ReadonlySignal<OrderRow[]>,
): OrderBoard => ({
  items: computed(() => boardItems(suggestions.value, rows.value)),
  isOnlyLate: signal(false),
  // ?col= (development only) is the mockup's «Columna (tablero)» on the phone; it starts on «Enviado».
  column: signal(devChoice("col", COLUMNS, { done: "received", cancel: "cancelled" }) ?? "sent"),
  sending: signal(null),
  receiving: signal(null),
});
