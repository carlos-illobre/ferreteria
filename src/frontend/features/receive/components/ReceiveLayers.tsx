// CU-13 RF-CO-02 RF-IN-11 RF-LP-08
import type { JSX } from "preact";
import { Overlay } from "@lib/ui/index";
import { SupplierPicker } from "@domain/SupplierPicker/SupplierPicker";
import { PhotoFlow } from "@domain/ProductPhoto/PhotoFlow";
import { getProductSample } from "../api";
import { useReceive } from "../useReceive";
import { PhotoDesk } from "./PhotoDesk";

const LinePhoto = (): JSX.Element | null => {
  const receive = useReceive();
  const product = receive.products.value.find(({ id }) => id === receive.photoId.value);
  if (!product) return null;
  const save = (photoUrl: string | null): void => {
    receive.products.value = receive.products.value.map((each) =>
      each.id === product.id ? { ...each, photoUrl } : each,
    );
  };
  return (
    <PhotoFlow
      key={product.id}
      product={product}
      sample={getProductSample(product)}
      onSave={save}
      onClose={() => (receive.photoId.value = null)}
    />
  );
};

// A supplier read wrong is corrected from the list; its open order (or none) follows (RF-CO-07).
const Supplier = (): JSX.Element | null => {
  const receive = useReceive();
  const anchor = receive.supplierAnchor.value;
  if (!anchor) return null;
  return (
    <SupplierPicker
      anchor={anchor}
      suppliers={receive.data.suppliers}
      selected={receive.supplier.value}
      title="El proveedor del remito"
      onPick={(supplier) => (receive.supplier.value = supplier ?? receive.supplier.value)}
      onClose={() => (receive.supplierAnchor.value = null)}
    />
  );
};

// The windows Recepción opens: the photo enlarged, a product's photo, the supplier list.
export const ReceiveLayers = (): JSX.Element => {
  const receive = useReceive();
  return (
    <>
      {receive.isZoomed.value && (
        <Overlay title="La foto del remito" icon="zoom-in" onClose={() => (receive.isZoomed.value = false)}>
          <PhotoDesk />
        </Overlay>
      )}
      <LinePhoto />
      <Supplier />
    </>
  );
};
