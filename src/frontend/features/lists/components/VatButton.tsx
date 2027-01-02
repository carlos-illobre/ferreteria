// CU-04 RF-LP-06: «¿Incluyen IVA?» of a list in force was answered wrong: whoever imports lists changes it.
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { Button } from "@modules/ui-kit/client/ui/index";
import type { SupplierList } from "@shared/lists/types";
import { isListUnread } from "../isListUnread";
import { useLists } from "../useLists";

export const VatButton = ({ list }: { list: SupplierList }): JSX.Element | null => {
  const { askVat } = useLists();
  if (!list.vat || isListUnread(list) || list.sheetId === undefined || !canDo("lists.import")) return null;
  return (
    <Button
      size="sm"
      variant="plain"
      isIcon
      icon="pencil"
      label={`Cambiar el IVA de ${list.supplier}`}
      tip="Cambiar si incluye IVA"
      data-more="Cambiar si incluye IVA"
      onClick={() => askVat(list)}
    />
  );
};
