// CU-04 RF-LP-07
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, CardBody, MoreBelow, Pill, SearchField } from "@modules/ui-kit/client/ui/index";
import { changeText } from "@shared/lists/changeText";
import type { PriceImport } from "@shared/lists/types";
import { useHistory } from "../useHistory";
import { ChangeFilter } from "./ChangeFilter";
import { ChangesTable } from "./ChangesTable";
import { DetailCounts } from "./DetailCounts";
import { HistoryEmpty } from "./HistoryEmpty";
import { MoreNote } from "./MoreNote";
import styles from "./ImportDetail.module.css";

const Head = ({ open }: { open: PriceImport }): JSX.Element => {
  const previous = useHistory().previous.value;
  return (
    <div class={styles.head}>
      <span class={styles.titles}>
        <h2 class={text.section}>{`${open.supplier} · ${open.importedAt}`}</h2>
        <span class={text.quieter}>
          {`${open.file}${previous ? ` comparada con la del ${previous.importedAt}` : ""}`}
        </span>
      </span>
      <Pill tone="urgent" icon="trending-up" class={text.num}>
        {`${changeText(open.averageChange ?? 0)} en promedio`}
      </Pill>
    </div>
  );
};

const Changes = (): JSX.Element => {
  const history = useHistory();
  return (
    <>
      <div class={styles.chg}>
        {history.rows.value.length > 0 && <ChangesTable />}
        <MoreNote />
      </div>

      <MoreBelow />
    </>
  );
};

// What the chosen import changed: the counts, a filter, a search and each product (P-12b).
export const ImportDetail = (): JSX.Element => {
  const history = useHistory();
  const open = history.open.value;
  if (!open || open.averageChange === null)
    return (
      <Card isFill isPop isPopBackwards>
        <HistoryEmpty />
      </Card>
    );
  return (
    <Card head={<Head open={open} />} isFill isPop isPopBackwards>
      <CardBody gap="s4" isScroll class={styles.body}>
        <DetailCounts open={open} />
        <div class={styles.tools}>
          <ChangeFilter />
          <SearchField
            class={styles.search}
            value={history.query.value}
            placeholder="Buscá un producto"
            inputProps={{ controls: "changes-table" }}
            data-shortcut="price-history.find"
            data-main-box
            onInput={(query) => (history.query.value = query)}
          />
        </div>
        <Changes />
      </CardBody>
    </Card>
  );
};
