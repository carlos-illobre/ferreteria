// CU-06 CU-12 RF-LP-15 RNF-08
import { showToast } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";

export interface AddToOrder {
  product: Product;
  // From a list the toast names the product; on its own screen it is already in sight.
  isNamed: boolean;
}

// RF-LP-15: the product goes to the draft order of its supplier (CU-12: one draft per supplier), with
// «Deshacer» (docs/ux/maqueta/fb.js FB.toOrder). Until the backend exists, only the toasts say it.
export const addToOrder = ({ product, isNamed }: AddToOrder): void => {
  const { supplier } = product;
  const text = isNamed
    ? `Se sumó «${product.name}» al pedido en borrador de ${supplier}`
    : `Se agregó al pedido de ${supplier} (borrador)`;
  const undo = (): void => {
    showToast({ text: `Se sacó del pedido de ${supplier}`, icon: "undo-2" });
  };
  showToast({ text, isOk: true, onUndo: undo });
};
