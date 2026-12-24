// CU-12: the board of Pedidos: the move it waits for and what it asks.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import type { BoardMoveResult } from "@modules/ui-kit/client/ui/index";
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

export const createBoard = (
  suggestions: Signal<SupplierSuggestions[]>,
  rows: ReadonlySignal<OrderRow[]>,
): OrderBoard => ({
  items: computed(() => boardItems(suggestions.value, rows.value)),
  isOnlyLate: signal(false),
  // The phone starts on «Enviado».
  column: signal<BoardCol>("sent"),
  sending: signal(null),
  receiving: signal(null),
});
