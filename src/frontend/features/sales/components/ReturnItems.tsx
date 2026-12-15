// CU-10 RF-VE-08
import type { JSX } from "preact";
import { formatDecimal } from "@lib/format/formatDecimal";
import { Field, Stepper } from "@lib/ui/index";
import type { DaySaleItem } from "@shared/sales/types";
import text from "@lib/theme/text.module.css";
import styles from "./ReturnItems.module.css";

export interface ReturnItemsProps {
  items: DaySaleItem[];
  // How much of each is returned.
  back: number[];
  onStep: (index: number, direction: 1 | -1) => void;
}

const unitOf = (item: DaySaleItem): string => item.unit ?? "un.";

// What the customer gives back, product by product (sales.html reason «ret-list»).
export const ReturnItems = ({ items, back, onStep }: ReturnItemsProps): JSX.Element => (
  <Field label="Qué devuelve">
    <div class={styles.list}>
      {items.map((item, index) => (
        <div key={item.name} class={styles.row}>
          <span class={text.grow}>
            <span class={text.row}>{item.name}</span>
            <br />
            <span class={text.quieter}>{`Llevó ${formatDecimal(item.quantity)} ${unitOf(item)}`}</span>
          </span>
          <Stepper
            class={styles.qty}
            value={formatDecimal(back[index] ?? 0)}
            unit={unitOf(item)}
            label="Cantidad que devuelve"
            hasPhoneForm={false}
            onStep={(direction) => onStep(index, direction)}
          />
        </div>
      ))}
    </div>
  </Field>
);
