// CU-04 RF-LP-02 RF-LP-04 RF-LP-05 RF-LP-06 RF-LP-16 RF-LP-18
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Empty } from "@modules/ui-kit/client/ui/index";
import { Pill, Table, TableCell, TableRow } from "@modules/ui-kit/client/ui/index";
import type { SupplierList } from "@shared/lists/types";
import { isListUnread } from "../isListUnread";
import { listStageNote } from "../listStage";
import { useLists } from "../useLists";
import { ListTile } from "./ListTile";
import { DownloadButton, canDownload } from "./DownloadButton";
import { ListStatePill } from "./ListStatePill";
import { SheetLink } from "./SheetLink";
import { VatButton } from "./VatButton";
import { StateHelp } from "./StateHelp";
import local from "./listsText.module.css";
import styles from "./ListsTable.module.css";

const columns = [
  { label: "Proveedor" },
  { label: "Importada" },
  { label: "Productos", isRight: true },
  { label: "IVA" },
  { label: "Estado" },
];
const downloadColumn = { label: "", isRight: true };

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

// The supplier and the file open the sheet as one (RF-VP-01).
const Name = ({ list }: { list: SupplierList }): JSX.Element => (
  <TableCell isLead>
    <ListTile list={list} />
    <span class={local.nm}>
      <SheetLink list={list}>
        <span class={text.row}>{list.supplier ?? "¿?"}</span>
        <span class={`${text.quieter} ${styles.file}`} data-sheet-name>
          {list.file}
        </span>
      </SheetLink>
      <span class={`${text.quieter} ${styles.under}`}>{list.importedAt}</span>
    </span>
  </TableCell>
);

// Whether its prices include VAT and where that comes from (RF-LP-05, RF-LP-06).
const Vat = ({ list }: { list: SupplierList }): JSX.Element => (
  <TableCell>
    <span class={`${text.row} ${styles.vat}`}>
      {list.vat?.label ?? "—"}
      <VatButton list={list} />
    </span>
    {list.vat && (
      <>
        <br />
        <span class={text.quieter}>{list.vat.source}</span>
      </>
    )}
  </TableCell>
);

// The state; a list the requested parser imported says so under it, and so does a file whose parser was asked (RF-LP-02,
// RF-LP-04).
const State = ({ list }: { list: SupplierList }): JSX.Element => (
  <TableCell>
    <span class={styles.state}>
      <ListStatePill list={list} />
      <StateHelp list={list} />
    </span>
    {listStageNote(list) && <span class={`${text.quieter} ${styles.note}`}>{listStageNote(list)}</span>}
  </TableCell>
);

const isOnControl = (event: MouseEvent): boolean => (event.target as Element).closest("button") !== null;

interface RowProps {
  list: SupplierList;
  hasDownloads: boolean;
}

// Beyond its name and its buttons, only a file waiting for a parser has something to say.
const Row = ({ list, hasDownloads }: RowProps): JSX.Element => {
  const lists = useLists();
  return (
    <TableRow
      isOpen={list.state === "new"}
      isMarkable={list.sheetId !== undefined}
      {...(isListUnread(list) && { onClick: (event) => isOnControl(event) || lists.tellState(list) })}
    >
      <Name list={list} />
      <TableCell class={text.quiet}>{list.importedAt}</TableCell>
      <Products list={list} />
      <Vat list={list} />
      <State list={list} />
      {hasDownloads && <TableCell isRight>{canDownload(list) && <DownloadButton list={list} />}</TableCell>}
    </TableRow>
  );
};

// One list per supplier, the last one imported, and the files waiting for a parser (P-12). «Descargar» (RF-LP-18) has the
// last column, which is not there for whoever may download none.
export const ListsTable = (): JSX.Element => {
  const lists = useLists().inTable.value;
  const hasDownloads = lists.some(canDownload);
  return (
    <Table
      columns={hasDownloads ? [...columns, downloadColumn] : columns}
      class={styles.table}
      empty={!lists.length && <Empty icon="inbox" title="Ninguna lista vigente" />}
    >
      {lists.map((list) => (
        <Row key={list.file} list={list} hasDownloads={hasDownloads} />
      ))}
    </Table>
  );
};
