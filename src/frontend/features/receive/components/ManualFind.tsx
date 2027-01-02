// CU-13 CU-18 RF-GE-08 RF-GE-09
import type { JSX } from "preact";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { ProductFinder } from "@domain/ProductFinder/ProductFinder";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import { useReceive } from "../useReceive";
import styles from "./ManualFind.module.css";

// Loaded by hand, or what a cut reading left out: why (the month's AI cap, when so) and the finder that adds each product that came.
export const ManualFind = (): JSX.Element | null => {
  const receive = useReceive();
  const isByHand = receive.isManual.value || receive.sheet.value === "kept";
  if (!isByHand || receive.step.value !== "verify") return null;
  return (
    <div class={styles.manual}>
      {aiSpend.value === "over" && <ReadProblem kind="over" />}
      <ProductFinder
        products={receive.products.value}
        placeholder="Buscá un producto que llegó"
        isMain
        onPick={receive.addLine}
      />
    </div>
  );
};
