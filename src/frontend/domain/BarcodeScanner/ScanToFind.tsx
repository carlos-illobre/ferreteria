// CU-06 RF-VE-01 RF-VE-10 RF-US-06
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { saveWithUndo } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import type { CameraSample } from "../CameraSample/CameraSample";
import { ScanDialog } from "./ScanDialog";
import { ScanUnknown } from "./ScanUnknown";

export interface ScanToFindProps {
  // Where the read code is looked for (and, if unknown, the product to associate it with).
  products: Product[];
  sample: CameraSample | null;
  phoneOwner: string | null;
  onFound: (product: Product) => void;
  onSaveBarcode: (product: Product, code: string | null) => void;
  onClose: () => void;
}

// Scan to find a product (CU-09 step 2, CU-11, CU-12): a known code gives its product; an unknown one
// stays in the same window and asks which product it is (RF-VE-10).
export const ScanToFind = (props: ScanToFindProps): JSX.Element => {
  const { products, onFound, onSaveBarcode, onClose } = props;
  const [unknown, setUnknown] = useState<string | null>(null);
  const onRead = (code: string): void => {
    const hit = products.find(({ barcode }) => barcode === code);
    if (!hit) return setUnknown(code);
    onClose();
    onFound(hit);
  };
  const associate = (product: Product, code: string): void => {
    const text = `El código quedó asociado a «${product.name}»`;
    const save = (value: string | null): void => onSaveBarcode(product, value);
    saveWithUndo({ save, before: product.barcode, after: code, text, isOk: true });
    onClose();
    onFound(product);
  };
  const after = unknown && (
    <ScanUnknown code={unknown} products={products} onPick={(product) => associate(product, unknown)} />
  );
  return <ScanDialog {...props} onRead={onRead} after={after || undefined} />;
};
