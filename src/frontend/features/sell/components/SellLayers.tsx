// CU-09 CU-06 RF-VE-01 RF-VE-10 RF-IN-11
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { scanSample } from "@domain/CameraSample/scanSample";
import { ProductCameraLayers } from "@domain/ProductCamera/ProductCameraLayers";
import { productEdits } from "@domain/ProductEdits/productEdits";
import type { Product } from "@shared/sell/types";
import { isSellable } from "../isSellable";
import { useSell } from "../useSell";
import { LineDetail } from "./LineDetail";

const useProduct = (id: string | null): Product | undefined =>
  useSell().products.value.find((product) => product.id === id);

// RF-SC-35: «Buscar por nombre»: once the window closed, which gives the cursor back to its button, the finder takes it.
const useToFinder = (isOpen: boolean): (() => void) => {
  const isAsked = useRef(false);
  useEffect(() => {
    if (isOpen || !isAsked.current) return;
    isAsked.current = false;
    document.querySelector<HTMLInputElement>('[data-shortcut="sell.find"]')?.focus();
  }, [isOpen]);
  return () => void (isAsked.current = true);
};

// The windows Vender opens over the sale (T3): the product's data, then the camera's over it: scan (what
// is read is added to the sale; an unknown code is associated first, CU-09 step 2, RF-VE-10), a
// product's barcode and its photo.
export const SellLayers = (): JSX.Element => {
  const sell = useSell();
  const barcodeOf = useProduct(sell.barcodeId.value);
  const photoOf = useProduct(sell.photoId.value);
  const toFinder = useToFinder(sell.isScanning.value);
  const scan = {
    products: sell.products.value.filter(isSellable),
    sample: scanSample({ screen: "sell", products: sell.products.value }),
    onFound: sell.addProduct,
    onClose: () => (sell.isScanning.value = false),
    onSearch: () => {
      toFinder();
      sell.isScanning.value = false;
    },
  };
  return (
    <>
      <LineDetail />
      <ProductCameraLayers
        scan={sell.isScanning.value ? scan : null}
        barcode={barcodeOf ? { product: barcodeOf, onClose: () => (sell.barcodeId.value = null) } : null}
        photo={photoOf ? { product: photoOf, onClose: () => (sell.photoId.value = null) } : null}
        onSaveBarcode={(product, code) => sell.saveBarcode(product.id, code)}
        onRemoveBarcode={productEdits(sell.products).removeBarcode}
        onSavePhoto={(product, photoUrl) => sell.savePhoto(product.id, photoUrl)}
      />
    </>
  );
};
