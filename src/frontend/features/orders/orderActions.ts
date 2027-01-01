// CU-12 RF-CO-05: what is done on an order: its lines, discounts, dates and sending it.
import { saveWithUndo } from "@modules/ui-kit/client/ui/Toast/saveWithUndo";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { productEdits } from "@domain/ProductEdits/productEdits";
import { type DiscountChain, isSameChain } from "@shared/orders/discountChain";
import type { OrderLine } from "@shared/orders/types";
import type { Product } from "@shared/sell/types";
import type { ShownOrder } from "./createOrder";
import { discountsOf } from "./discountsOf";
import { keepDiscounts } from "./keepDiscounts";
import { keepLines, keepOrder } from "./keepOrder";
import { lineKey } from "./lineKey";
import { productLine } from "./productLine";
import { suggestionActions, type SuggestionActions } from "./suggestionActions";

export interface OrderActions extends SuggestionActions {
  step: (key: string, direction: 1 | -1) => void;
  // RF-CO-05: the line's own discounts; the order's are not of its own.
  setLineDiscounts: (key: string, chain: DiscountChain) => void;
  setDiscounts: (chain: DiscountChain) => void;
  remove: (key: string) => void;
  add: (product: Product) => void;
  setExpected: (day: string) => void;
  // RF-VE-10: an unknown code scanned stays with the product picked; returns its «Deshacer».
  saveBarcode: (productId: string, code: string) => () => void;
}

const mapLine = (store: ShownOrder, key: string, change: (line: OrderLine) => OrderLine): void =>
  keepOrder(store, {
    ...store.order.value,
    lines: store.order.value.lines.map((line) => (lineKey(line) === key ? change(line) : line)),
  });

// RF-LP-16: from the finder or the camera, at the offer's price if there is one; again, one more.
const add = (store: ShownOrder, product: Product): void => {
  const { lines } = store.order.value;
  store.latestId.value = product.id;
  const there = lines.find((line) => line.productId === product.id);
  if (there) mapLine(store, product.id, (line) => ({ ...line, quantity: line.quantity + 1 }));
  else keepLines(store, [...lines, productLine(product, 1, store.offers[product.id] ?? null)]);
  showToast({ text: `Se sumó «${product.name}»`, isOk: true });
};

export const orderActions = (store: ShownOrder): OrderActions => ({
  step: (key, direction) =>
    mapLine(store, key, (line) => ({ ...line, quantity: Math.max(1, line.quantity + direction) })),
  setLineDiscounts: (key, chain) => {
    const isOwn = !isSameChain(chain, store.order.value.discounts);
    const own = isOwn ? discountsOf(chain) : { discounts: null, discount: null };
    keepDiscounts(store, {
      ...store.order.value,
      lines: store.order.value.lines.map((line) => (lineKey(line) === key ? { ...line, ...own } : line)),
    });
  },
  setDiscounts: (chain) => keepDiscounts(store, { ...store.order.value, ...discountsOf(chain) }),
  remove: (key) => {
    const before = store.order.value.lines;
    saveWithUndo({
      save: (lines: OrderLine[]) => keepLines(store, lines),
      before,
      after: before.filter((line) => lineKey(line) !== key),
      text: "Se sacó del pedido",
    });
  },
  add: (product) => add(store, product),
  setExpected: (day) => keepOrder(store, { ...store.order.value, expectedOn: day }),
  saveBarcode: productEdits(store.products).saveBarcode,
  ...suggestionActions(store),
});
