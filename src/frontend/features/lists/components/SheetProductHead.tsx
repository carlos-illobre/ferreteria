// CU-27 RF-VP-21 RF-VE-10 RF-IN-11: our product in a sheet's row, with its photo and its barcode, that can be changed as on
// any screen.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { deviceRows } from "@domain/DeviceCatalog/deviceCatalog";
import { ProductCameraLayers } from "@domain/ProductCamera/ProductCameraLayers";
import { productEdits } from "@domain/ProductEdits/productEdits";
import { ProductHead } from "@domain/ProductHead/ProductHead";
import type { CatalogRow } from "@shared/catalog/types";

export const SheetProductHead = ({ product }: { product: CatalogRow }): JSX.Element => {
  const [layer, setLayer] = useState<"photo" | "barcode" | null>(null);
  const [edits] = useState(() => productEdits(deviceRows));
  const window = { product, onClose: () => setLayer(null) };
  return (
    <>
      <ProductHead
        product={product}
        sub={`${product.brand} · ${product.presentation}`}
        onPhoto={() => setLayer("photo")}
        onBarcode={() => setLayer("barcode")}
        onRemoveBarcode={(code) => edits.removeBarcode(product, code)}
      />
      <ProductCameraLayers
        scan={null}
        barcode={layer === "barcode" ? window : null}
        photo={layer === "photo" ? window : null}
        onSaveBarcode={({ id }, code) => edits.saveBarcode(id, code)}
        onRemoveBarcode={edits.removeBarcode}
        onSavePhoto={({ id }, photoUrl) => edits.savePhoto(id, photoUrl)}
      />
    </>
  );
};
