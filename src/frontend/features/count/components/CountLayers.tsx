// CU-11 CU-06 RF-IN-06 RF-IN-07 RF-IN-08 RF-IN-11 RF-VE-10
import type { JSX } from "preact";
import { ProductCameraLayers } from "@domain/ProductCamera/ProductCameraLayers";
import { StockPlaceDialog } from "@domain/StockPlace/StockPlaceDialog";
import { WriteOffDialog } from "@domain/WriteOff/WriteOffDialog";
import type { Product } from "@shared/sell/types";
import { getProductSample, getScanSample } from "../api";
import { useCount } from "../useCount";
import { PickSheet } from "./PickSheet";

// What is read opens its product to count it; an unknown code is associated first (RF-VE-10); a
// product's photo is seen or taken.
const Camera = (): JSX.Element => {
  const count = useCount();
  const products = count.products.value;
  const photo = products.find(({ id }) => id === count.photoId.value);
  const scan = {
    products,
    sample: getScanSample(products, count.productId.value),
    onFound: count.open,
    onClose: () => (count.isScanning.value = false),
  };
  return (
    <ProductCameraLayers
      phoneOwner={count.data.phoneOwner}
      sampleOf={getProductSample}
      scan={count.isScanning.value ? scan : null}
      photo={photo ? { product: photo, onClose: () => (count.photoId.value = null) } : null}
      onSaveBarcode={(product, code) => count.saveBarcode(product.id, code)}
      onSavePhoto={(product, photoUrl) => count.savePhoto(product.id, photoUrl)}
    />
  );
};

// The window on the product being counted: where it is and its minimum.
const Place = ({ product }: { product: Product }): JSX.Element => {
  const count = useCount();
  return (
    <StockPlaceDialog
      product={product}
      place={count.places.value[product.id] ?? { location: null, minStock: null }}
      onSave={(next) => count.savePlace(product.id, next)}
      onClose={() => (count.isPlacing.value = false)}
    />
  );
};

// A write-off of the product on screen; with none, the window searches it first (FB.baja(null)).
const WriteOff = (): JSX.Element => {
  const count = useCount();
  return (
    <WriteOffDialog
      product={count.product.value ?? undefined}
      products={count.products.value}
      onSave={(writeOff) => count.writeOff(writeOff, false)}
      onUndo={(writeOff) => count.writeOff(writeOff, true)}
      onClose={() => (count.isWritingOff.value = false)}
    />
  );
};

// The windows Inventario opens: scan, the product's place, a write-off, a photo and the phone's search.
export const CountLayers = (): JSX.Element => {
  const count = useCount();
  const product = count.product.value;
  return (
    <>
      <Camera />
      {product && count.isPlacing.value && <Place product={product} />}
      {count.isWritingOff.value && <WriteOff />}
      {count.isPicking.value && <PickSheet />}
    </>
  );
};
