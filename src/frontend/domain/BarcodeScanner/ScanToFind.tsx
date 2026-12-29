// CU-06 RF-VE-01 RF-VE-10 RF-US-06 RF-LP-19
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { saveWithUndo } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { barcodeGroups } from "../BarcodeText/barcodeGroups";
import type { CameraSample } from "../CameraSample/CameraSample";
import { catalogPrep, isCatalogReady } from "../DeviceCatalog/deviceCatalog";
import { PrepNotice } from "../ProductFinder/PrepNotice";
import { ScanDialog } from "./ScanDialog";
import { scanAnswer } from "./scanAnswer";
import { ScanUnknown } from "./ScanUnknown";

export interface ScanToFindProps {
  // Where the read code is looked for (and, if unknown, the product to associate it with).
  products: Product[];
  sample: CameraSample | null;
  onFound: (product: Product) => void;
  onSaveBarcode: (product: Product, code: string | null) => void;
  onClose: () => void;
  // To the finder, from the window (ScanDialog).
  onSearch?: (() => void) | undefined;
}

// Before the first download has started (the kept copy is still being read).
const notStarted = { percent: 0, isStopped: false };

// In place of the camera while the code waits for the catalog: how much of it came, and that the code is looked up then.
const Waiting = ({ code }: { code: string }): JSX.Element => (
  <PrepNotice prep={catalogPrep.value ?? notStarted} query={barcodeGroups(code).join(" ")} />
);

// Scan to find a product (CU-09 step 2, CU-11, CU-12): a known code gives its product; an unknown one
// stays in the same window and asks which product it is (RF-VE-10). A code read while the device's catalog is
// not in yet waits for it, as the finders do (RF-LP-19), and is looked up then.
export const ScanToFind = (props: ScanToFindProps): JSX.Element => {
  const { products, onFound, onSaveBarcode, onClose } = props;
  const [waiting, setWaiting] = useState<string | null>(null);
  const [unknown, setUnknown] = useState<string | null>(null);
  const isReady = isCatalogReady.value;
  const onRead = (code: string): void => {
    const answer = scanAnswer({ code, products, isReady });
    setWaiting(answer === "waiting" ? code : null);
    if (answer === "waiting") return;
    if (answer === "unknown") return setUnknown(code);
    onClose();
    onFound(answer.product);
  };
  useEffect(() => {
    if (waiting !== null) onRead(waiting);
  }, [waiting, isReady, products]);
  const associate = (product: Product, code: string): void => {
    const text = `El código quedó asociado a «${product.name}»`;
    const save = (value: string | null): void => onSaveBarcode(product, value);
    saveWithUndo({ save, before: product.barcode, after: code, text, isOk: true });
    onClose();
    onFound(product);
  };
  const prep = waiting !== null && <Waiting code={waiting} />;
  const after = unknown && (
    <ScanUnknown code={unknown} products={products} onPick={(product) => associate(product, unknown)} />
  );
  return <ScanDialog {...props} onRead={onRead} after={prep || after || undefined} />;
};
