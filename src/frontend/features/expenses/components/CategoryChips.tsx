// CU-15 RF-RE-03
import type { JSX } from "preact";
import { Chip, Help, useViewport } from "@lib/ui/index";
import { useExpenses } from "../useExpenses";
import styles from "./AddCostDialog.module.css";

export interface CategoryChipsProps {
  value: string;
  onPick: (category: string) => void;
}

// The categories of Administración, one chosen (the filters, «Por categoría» and the taxes come from it).
export const CategoryChips = ({ value, onPick }: CategoryChipsProps): JSX.Element => (
  <div class={styles.field}>
    <span class={`${styles.label} ${styles.tight}`}>
      Categoría
      {!useViewport().isPhone.value && (
        <Help title="La categoría">
          Sirve para agrupar: los filtros de arriba, el total «Por categoría» y los impuestos pagados del mes
          salen de acá. Las categorías se cambian en Administración.
        </Help>
      )}
    </span>
    <div class={styles.chips} role="radiogroup" aria-label="Categoría">
      {useExpenses().data.categories.map((category) => (
        <Chip key={category} isSelected={category === value} onClick={() => onPick(category)}>
          {category}
        </Chip>
      ))}
    </div>
  </div>
);
