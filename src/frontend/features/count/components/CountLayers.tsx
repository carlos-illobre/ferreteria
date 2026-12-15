// CU-11 CU-06 RF-IN-06 RF-IN-07 RF-IN-08 RF-IN-11 RF-VE-10
import type { JSX } from "preact";
import { ScanToFind } from "@domain/BarcodeScanner/ScanToFind";
import { PhotoFlow } from "@domain/ProductPhoto/PhotoFlow";
import { StockPlaceDialog } from "@domain/StockPlace/StockPlaceDialog";
import { WriteOffDialog } from "@domain/WriteOff/WriteOffDialog";
import type { Product } from "@shared/sell/types";
import { getProductSample, getScanSample } from "../api";
import { useCount } from "../useCount";
import { PickSheet } from "./PickSheet";

// What is read opens its product to count it; an unknown code is associated first (RF-VE-10).
const Scan = (): JSX.Element => {
  const count = useCount();
  const products = count.products.value;
  return (
    <ScanToFind
      products={products}
      sample={getScanSample(products, count.productId.value)}
      phoneOwner={count.data.phoneOwner}
      onFound={(product) => count.open(product)}
      onSaveBarcode={(product, code) => count.saveBarcode(product.id, code)}
      onClose={() => (count.isScanning.value = false)}
    />
  );
};

const Photo = (): JSX.Element | null => {
  const count = useCount();
  const product = count.products.value.find(({ id }) => id === count.photoId.value);
  if (!product) return null;
  return (
    <PhotoFlow
      key={product.id}
      product={product}
      sample={getProductSample(product)}
      onSave={(photoUrl) => count.savePhoto(product.id, photoUrl)}
      onClose={() => (count.photoId.value = null)}
    />
  );
};

// The window on the product being counted: where it is and its minimum.
const ProductLayers = ({ product }: { product: Product }): JSX.Element => {
  const count = useCount();
  const place = count.places.value[product.id] ?? { location: null, minStock: null };
  return (
    <>
      {count.isPlacing.value && (
        <StockPlaceDialog
          product={product}
          place={place}
          onSave={(next) => count.savePlace(product.id, next)}
          onClose={() => (count.isPlacing.value = false)}
        />
      )}
    </>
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

// The windows Inventario opens: scan, the product's, its photo, and the phone's search by name.
export const CountLayers = (): JSX.Element => {
  const count = useCount();
  const product = count.product.value;
  return (
    <>
      {count.isScanning.value && <Scan />}
      {product && <ProductLayers product={product} />}
      {count.isWritingOff.value && <WriteOff />}
      <Photo />
      {count.isPicking.value && <PickSheet />}
    </>
  );
};
