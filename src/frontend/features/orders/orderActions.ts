import { showToast } from "@lib/ui/index";
import type { OrderLine } from "@shared/orders/types";
import type { Product } from "@shared/sell/types";
import { getOffer, saveProduct } from "./api";
import type { OrderStore } from "./createOrder";
import { keepLines, keepOrder } from "./keepOrder";
import { lineKey } from "./lineKey";
import { productLine } from "./productLine";
import { suggestionActions, type SuggestionActions } from "./suggestionActions";

export interface OrderActions extends SuggestionActions {
  step: (key: string, direction: 1 | -1) => void;
  // RF-CO-05: the line's own discount; the order's one is no discount of its own.
  setLineDiscount: (key: string, discount: number) => void;
  setDiscount: (discount: number) => void;
  remove: (key: string) => void;
  add: (product: Product) => void;
  setExpected: (day: string) => void;
  // RF-VE-10: an unknown code scanned stays with the product picked (null: back to none, «Deshacer»).
  saveBarcode: (productId: string, barcode: string | null) => void;
}

const mapLine = (store: OrderStore, key: string, change: (line: OrderLine) => OrderLine): void =>
  keepOrder(store, {
    ...store.order.value,
    lines: store.order.value.lines.map((line) => (lineKey(line) === key ? change(line) : line)),
  });

// RF-LP-16: from the finder or the camera, at the offer's price if there is one; again, one more.
const add = (store: OrderStore, product: Product): void => {
  const { lines } = store.order.value;
  const there = lines.find((line) => line.productId === product.id);
  if (there) mapLine(store, product.id, (line) => ({ ...line, quantity: line.quantity + 1 }));
  else keepLines(store, [...lines, productLine(product, 1, getOffer(product.id))]);
  showToast({ text: `Se sumó «${product.name}»`, isOk: true });
};

const saveBarcode = (store: OrderStore, id: string, barcode: string | null): void => {
  store.products.value = store.products.value.map((product) => {
    if (product.id !== id) return product;
    const changed = { ...product, barcode };
    void saveProduct(changed);
    return changed;
  });
};

export const orderActions = (store: OrderStore): OrderActions => ({
  step: (key, direction) =>
    mapLine(store, key, (line) => ({ ...line, quantity: Math.max(1, line.quantity + direction) })),
  setLineDiscount: (key, discount) =>
    mapLine(store, key, (line) => ({
      ...line,
      discount: discount === store.order.value.discount ? null : discount,
    })),
  setDiscount: (discount) => keepOrder(store, { ...store.order.value, discount }),
  remove: (key) => {
    const before = store.order.value.lines;
    keepLines(
      store,
      before.filter((line) => lineKey(line) !== key),
    );
    showToast({ text: "Se sacó del pedido", onUndo: () => keepLines(store, before) });
  },
  add: (product) => add(store, product),
  setExpected: (day) => keepOrder(store, { ...store.order.value, expectedOn: day }),
  saveBarcode: (productId, barcode) => saveBarcode(store, productId, barcode),
  ...suggestionActions(store),
});
