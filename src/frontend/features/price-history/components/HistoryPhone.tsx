// CU-04 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, CardBody, Pill, SearchField, Select, Stack } from "@modules/ui-kit/client/ui/index";
import { changeText } from "@shared/lists/changeText";
import type { PriceImport } from "@shared/lists/types";
import { useHistory } from "../useHistory";
import { ChangeFilter } from "./ChangeFilter";
import { DetailCounts } from "./DetailCounts";
import { HistoryEmpty } from "./HistoryEmpty";
import { HistorySupplier } from "./HistorySupplier";
import { MoreNote } from "./MoreNote";
import { PhoneChanges } from "./PhoneChanges";
import styles from "./HistoryPhone.module.css";

const labelOf = (each: PriceImport): string =>
  `${each.supplier} · ${each.importedAt}${each.averageChange === null ? "" : ` · ${changeText(each.averageChange)}`}`;

// The imports in a list to choose from: the phone has no room for both columns.
const ImportSelect = (): JSX.Element | null => {
  const history = useHistory();
  if (!history.shown.value.length) return null;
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
    <CardBody>
      <div class={styles.row}>
        <span class={`${text.quieter} ${text.grow}`}>
          {`${open.file} · ${countText(open.productCount, "producto", { hasThousands: true })}`}
        </span>
        <Pill tone="urgent" class={text.num}>
          {changeText(open.averageChange ?? 0)}
        </Pill>
      </div>
      <DetailCounts open={open} isPhone />
    </CardBody>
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
      <Stack>
        <PhoneChanges />
        <MoreNote />
      </Stack>
    </>
  );
};

// The phone: the supplier and the import on top, what changed under them.
export const HistoryPhone = (): JSX.Element => (
  <Stack>
    <HistorySupplier class={styles.supplier} />
    <ImportSelect />
    <Detail />
  </Stack>
);
