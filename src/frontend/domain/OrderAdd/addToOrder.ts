// CU-06 CU-12 RF-LP-15 RNF-08: «Al pedido de PROVEEDOR» from Productos and from a product's own screen.
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import type { Product } from "@shared/sell/types";
import { saveToOrder } from "./orderAddApi";

export interface AddToOrder {
  product: Product;
  // From a list the toast names the product; on its own screen it is already in sight.
  isNamed: boolean;
}

// RF-LP-15: one more of the product goes to the draft order of its supplier (CU-12: one draft per supplier), sent
// once «Deshacer» is gone (ADR-0027 §3).
export const addToOrder = ({ product, isNamed }: AddToOrder): void => {
  const { supplier, name } = product;
  const text = isNamed
    ? `Se sumó «${name}» al pedido en borrador de ${supplier}`
    : `Se agregó al pedido de ${supplier} (borrador)`;
  sendWithUndo({
    toast: { text, isOk: true, undoneText: `Se sacó del pedido de ${supplier}` },
    send: (key) => saveToOrder(product.id, key),
    undo: () => undefined,
    failedText: `No se pudo sumar «${name}» al pedido de ${supplier}`,
    savedText: `Se sumó «${name}» al pedido de ${supplier}`,
  });
};
