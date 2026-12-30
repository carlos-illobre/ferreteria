// CU-06 CU-07 RF-PR-02 RF-PR-04 RF-PR-05 RF-LP-13
import type { JSX } from "preact";
import { Help, useViewport } from "@modules/ui-kit/client/ui/index";
import { MarkupPicker } from "../MarkupPicker/MarkupPicker";
import styles from "./ProductDetail.module.css";

export interface ProductMarkupProps {
  markups: number[];
  value: number | null;
  onChange: (markup: number) => void;
  isStart?: boolean;
}

// RF-PR-02: the markup, remembered for the next sale of this product.
export const ProductMarkup = ({ markups, value, onChange, isStart }: ProductMarkupProps): JSX.Element => (
  <div class={styles.markup}>
    <div class={styles.markupHead}>
      <span class={styles.groupHead}>Ganancia</span>
      {!useViewport().isPhone.value && (
        <Help title="El porcentaje">
          Elegí cuánto querés ganar sobre el costo. Queda recordado para la próxima vez que vendas este
          producto.
        </Help>
      )}
    </div>
    <MarkupPicker markups={markups} value={value} onChange={onChange} isStart={isStart} />
  </div>
);
