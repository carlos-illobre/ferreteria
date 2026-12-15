// CU-04 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { formatThousands } from "@lib/format/formatThousands";
import { Card, Pill, SearchField, Select } from "@lib/ui/index";
import { SupplierButton } from "@domain/SupplierPicker/SupplierButton";
import { changeText } from "@shared/lists/changeText";
import type { PriceImport } from "@shared/lists/types";
import { useHistory } from "../useHistory";
import { ChangeFilter } from "./ChangeFilter";
import { DetailCounts } from "./DetailCounts";
import { HistoryEmpty } from "./HistoryEmpty";
import { MoreNote } from "./MoreNote";
import { PhoneChanges } from "./PhoneChanges";
import text from "./historyText.module.css";
import styles from "./HistoryPhone.module.css";

const labelOf = (each: PriceImport): string =>
  `${each.supplier} · ${each.importedAt}${each.averageChange === null ? "" : ` · ${changeText(each.averageChange)}`}`;

// The imports in a list to choose from: the phone has no room for both columns.
const ImportSelect = (): JSX.Element | null => {
  const history = useHistory();
  if (!history.data.imports.length) return null;
  return (
    <Select
      label="Importación"
      options={history.shown.value.map((each) => ({ value: each.id, label: labelOf(each) }))}
      value={history.openId.value ?? ""}
      onChange={history.pickImport}
    />
  );
};

// The file with its products (on the computer they are a count) and the average change.
const Summary = ({ open }: { open: PriceImport }): JSX.Element => (
  <Card>
    <div class={`${styles.body} ${styles.stack}`}>
      <div class={styles.row}>
        <span class={`${text.quieter} ${styles.grow}`}>
          {`${open.file} · ${formatThousands(open.productCount)} productos`}
        </span>
        <Pill tone="urgent" class={text.num}>
          {changeText(open.averageChange ?? 0)}
        </Pill>
      </div>
      <DetailCounts open={open} isPhone />
    </div>
  </Card>
);

const Detail = (): JSX.Element => {
  const history = useHistory();
  const open = history.open.value;
  if (!open || open.averageChange === null)
    return (
      <Card>
        <HistoryEmpty />
      </Card>
    );
  return (
    <>
      <Summary open={open} />
      <ChangeFilter isPhone />
      <SearchField
        value={history.query.value}
        placeholder="Buscá un producto"
        onInput={(query) => (history.query.value = query)}
      />
      <div class={styles.stack}>
        <PhoneChanges />
        <MoreNote />
      </div>
    </>
  );
};

// The phone: the supplier and the import on top, what changed under them (docs/ux/maqueta/phone/price-history).
export const HistoryPhone = (): JSX.Element => {
  const history = useHistory();
  return (
    <div class={styles.stack}>
      <SupplierButton
        supplier={history.supplier.value}
        allLabel="Todos los proveedores"
        class={styles.supplier}
        onOpen={(anchor) => (history.supplierAnchor.value = anchor)}
      />
      <ImportSelect />
      <Detail />
    </div>
  );
};
