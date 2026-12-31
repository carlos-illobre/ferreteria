// CU-04 RF-LP-02 RF-LP-04 RF-LP-05 RF-LP-06 RF-LP-16 RF-LP-18
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Empty } from "@modules/ui-kit/client/ui/index";
import { Pill, RowName, Table, TableCell, TableRow } from "@modules/ui-kit/client/ui/index";
import type { SupplierList } from "@shared/lists/types";
import { listStageNote } from "../listStage";
import { useLists } from "../useLists";
import { ListTile } from "./ListTile";
import { DownloadButton, canDownload } from "./DownloadButton";
import { ListStatePill } from "./ListStatePill";
import { StateHelp } from "./StateHelp";
import { ViewButton } from "./ViewButton";
import local from "./listsText.module.css";
import styles from "./ListsTable.module.css";

const columns = [
  { label: "Proveedor" },
  { label: "Importada" },
  { label: "Productos", isRight: true },
  { label: "IVA" },
  { label: "Estado" },
];

const Products = ({ list }: { list: SupplierList }): JSX.Element => (
  <TableCell isRight class={`${text.row} ${text.num}`}>
    {list.productCount ? formatThousands(list.productCount) : "—"}
    {list.offerCount > 0 && (
      <>
        <br />
        <Pill tone="action">{countText(list.offerCount, "oferta")}</Pill>
      </>
    )}
  </TableCell>
);

const Name = ({ list }: { list: SupplierList }): JSX.Element => (
  <TableCell isLead>
    <ListTile list={list} />
    <span class={local.nm}>
      <RowName>{list.supplier ?? "¿?"}</RowName>
      <span class={text.quieter}>{list.file}</span>
      <span class={`${text.quieter} ${styles.under}`}>{list.importedAt}</span>
    </span>
  </TableCell>
);

// Whether its prices include VAT and where that comes from (RF-LP-05, RF-LP-06).
const Vat = ({ vat }: Pick<SupplierList, "vat">): JSX.Element => (
  <TableCell>
    <span class={`${text.row} ${styles.vat}`}>{vat?.label ?? "—"}</span>
    {vat && (
      <>
        <br />
        <span class={text.quieter}>{vat.source}</span>
      </>
    )}
  </TableCell>
);

// The state, «Ver» (RF-VP-01) and «Descargar» (RF-LP-18) at the row's end; a list the requested parser imported says so
// under the state, and so does a file whose parser was asked (RF-LP-02, RF-LP-04).
const State = ({ list }: { list: SupplierList }): JSX.Element => (
  <TableCell>
    <span class={styles.state}>
      <span class={styles.pill}>
        <ListStatePill list={list} />
        <StateHelp list={list} />
      </span>
      <span class={styles.buttons}>
        <ViewButton list={list} />
        {canDownload(list) && <DownloadButton list={list} />}
      </span>
    </span>
    {listStageNote(list) && <span class={`${text.quieter} ${styles.note}`}>{listStageNote(list)}</span>}
  </TableCell>
);

// The row's own name is the row.
const isOnControl = (event: MouseEvent): boolean =>
  (event.target as Element).closest("button:not([data-mark-main])") !== null;

const Row = ({ list }: { list: SupplierList }): JSX.Element => {
  const lists = useLists();
  return (
    <TableRow isOpen={list.state === "new"} onClick={(event) => isOnControl(event) || lists.tellState(list)}>
      <Name list={list} />
      <TableCell class={text.quiet}>{list.importedAt}</TableCell>
      <Products list={list} />
      <Vat vat={list.vat} />
      <State list={list} />
    </TableRow>
  );
};

// One list per supplier, the last one imported, and the files waiting for a parser (P-12).
export const ListsTable = (): JSX.Element => {
  const lists = useLists().lists.value;
  return (
    <Table
      columns={columns}
      class={styles.table}
      empty={!lists.length && <Empty icon="inbox" title="Ninguna lista vigente" />}
    >
      {lists.map((list) => (
        <Row key={list.file} list={list} />
      ))}
    </Table>
  );
};
