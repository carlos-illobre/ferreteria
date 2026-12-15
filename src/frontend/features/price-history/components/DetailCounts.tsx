// CU-04 RF-LP-07
import type { JSX } from "preact";
import { formatThousands } from "@lib/format/formatThousands";
import { Stack } from "@lib/ui/index";
import type { PriceImport } from "@shared/lists/types";
import styles from "./DetailCounts.module.css";

const countsOf = (open: PriceImport, isPhone: boolean): [string, number][] => [
  ...(isPhone ? [] : [["Productos", open.productCount] as [string, number]]),
  ["Subieron", open.upCount],
  ["Bajaron", open.downCount],
  ["Nuevos", open.newCount],
  ["Ya no están", open.goneCount],
];

export interface DetailCountsProps {
  open: PriceImport;
  // Two by two, without the products (they go with the file's name).
  isPhone?: boolean;
}

// How many products the list has, rose, went down, are new and are gone. They come in again each time
// another import is chosen (T5: added to the mockup's motion).
export const DetailCounts = ({ open, isPhone = false }: DetailCountsProps): JSX.Element => (
  <Stack gap="s2" isStaggered step={40} class={isPhone ? styles.two : styles.five}>
    {countsOf(open, isPhone).map(([label, value]) => (
      <div key={`${open.id}-${label}`} class={styles.box}>
        <span class={styles.label}>{label}</span>
        <span class={styles.number}>{formatThousands(value)}</span>
      </div>
    ))}
  </Stack>
);
