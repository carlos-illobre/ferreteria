// CU-07 RF-PR-02 RF-US-22
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { MarkupPicker } from "@domain/MarkupPicker/MarkupPicker";
import { useProductRecord } from "../useProductRecord";

// RF-PR-02: the % chosen, remembered for the product's next sale; choosing it asks for «Cambiar productos».
export const RecordMarkup = (): JSX.Element | null => {
  const record = useProductRecord();
  if (!canDo("products.edit")) return null;
  return (
    <MarkupPicker
      markups={record.data.settings.markups}
      value={record.markup.value}
      onChange={record.setMarkup}
    />
  );
};
