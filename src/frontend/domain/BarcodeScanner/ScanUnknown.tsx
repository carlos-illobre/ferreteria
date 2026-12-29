// CU-06 RF-VE-01 RF-VE-10 RF-US-06 RF-US-22
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { Notice } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { canDo } from "../Access/canDo";
import { isCutHere } from "../Offline/isCutHere";
import { barcodeGroups } from "../BarcodeText/barcodeGroups";
import { ProductFinder } from "../ProductFinder/ProductFinder";
import styles from "./BarcodeScanner.module.css";

export interface ScanUnknownProps {
  code: string;
  products: Product[];
  onPick: (product: Product) => void;
}

// RF-VE-10: a code nobody has is associated, once and for all, with the product found by name; associating it asks
// for «Cambiar productos» (RF-US-22): without it, or in a cut (RF-SC-01), the notice only says the code is unknown.
export const ScanUnknown = ({ code, products, onPick }: ScanUnknownProps): JSX.Element => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.querySelector("input")?.focus(), []);
  const canAssociate = canDo("products.edit") && !isCutHere();
  return (
    <div ref={box} class={styles.stack}>
      <Notice tone="info" icon="barcode" isInline>
        {"No conocemos el código "}
        <b class={styles.code}>{barcodeGroups(code).join(" ")}</b>
        {canAssociate ? ". Buscá el producto: el código le queda asociado para siempre." : "."}
      </Notice>
      {canAssociate && (
        <ProductFinder products={products} placeholder="Buscá el producto" isInline onPick={onPick} />
      )}
    </div>
  );
};
