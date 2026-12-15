// CU-12 RF-CO-05 RF-IN-07
import type { JSX } from "preact";
import { SupplierPicker } from "@domain/SupplierPicker/SupplierPicker";
import { useOrders } from "../useOrders";

// A new order: only its supplier is chosen; the ones with a draft come first (it goes on with it), then
// the ones with suggested products (docs/ux/maqueta orders.html newOrder).
export const NewOrderPicker = (): JSX.Element | null => {
  const orders = useOrders();
  const anchor = orders.pickerAnchor.value;
  if (!anchor) return null;
  const draftOf = (supplier: string): string | undefined =>
    orders.orders.value.find((order) => order.supplier === supplier && order.status === "draft")?.id;
  const suggestedOf = (supplier: string): number =>
    orders.suggestions.value.find((group) => group.supplier === supplier)?.products.length ?? 0;
  const rank = (supplier: string): number => (draftOf(supplier) ? 0 : suggestedOf(supplier) ? 1 : 2);
  const all = orders.settings.suppliers;
  const sorted = [...all].sort((a, b) => rank(a) - rank(b) || all.indexOf(a) - all.indexOf(b));
  const subOf = (supplier: string): string => {
    const draft = draftOf(supplier);
    if (draft) return `Seguir el borrador ${draft}`;
    const count = suggestedOf(supplier);
    return count ? `${count} sugeridos por stock mínimo` : "Sin sugeridos";
  };
  return (
    <SupplierPicker
      anchor={anchor}
      suppliers={sorted}
      selected={null}
      title="¿A qué proveedor?"
      subOf={subOf}
      onPick={(supplier) => supplier && orders.openFor(supplier, false)}
      onClose={() => (orders.pickerAnchor.value = null)}
    />
  );
};
