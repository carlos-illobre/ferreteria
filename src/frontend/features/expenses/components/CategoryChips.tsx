// CU-15 RF-RE-03
import type { JSX } from "preact";
import { ChipGroup, Field, Help, useViewport } from "@modules/ui-kit/client/ui/index";
import { useExpenses } from "../useExpenses";

export interface CategoryChipsProps {
  value: string;
  onPick: (category: string) => void;
}

const CategoryHelp = (): JSX.Element => (
  <Help title="La categoría">
    Sirve para agrupar: los filtros de arriba, el total «Por categoría» y los impuestos pagados del mes salen
    de acá. Las categorías se cambian en Administración.
  </Help>
);

// The categories of Administración, one chosen (the filters, «Por categoría» and the taxes come from it).
export const CategoryChips = ({ value, onPick }: CategoryChipsProps): JSX.Element => (
  <Field label="Categoría" help={useViewport().isPhone.value ? null : <CategoryHelp />} isTight>
    <ChipGroup
      options={useExpenses().data.categories.map((category) => ({ value: category, label: category }))}
      value={value}
      label="Categoría"
      onChange={onPick}
    />
  </Field>
);
