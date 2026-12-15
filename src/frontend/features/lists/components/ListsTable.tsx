// CU-04 RF-LP-04 RF-LP-05 RF-LP-06 RF-LP-16
import type { JSX } from "preact";
import { countText } from "@lib/format/countText";
import { formatThousands } from "@lib/format/formatThousands";
import text from "@lib/theme/text.module.css";
import { Empty } from "@lib/ui/index";
import { Help, Pill, Table, TableCell, TableRow } from "@lib/ui/index";
import type { SupplierList } from "@shared/lists/types";
import { useLists } from "../useLists";
import { ListTile } from "./ListTile";
import { ListStatePill } from "./ListStatePill";
import local from "./listsText.module.css";
import styles from "./ListsTable.module.css";

const columns = [
  { label: "Proveedor" },
  { label: "Importada" },
  { label: "Productos", isRight: true },
  { label: "IVA" },
  { label: "Estado" },
];

// A file no reader could take: why, behind its «?».
const StateHelp = ({ state }: Pick<SupplierList, "state">): JSX.Element | null => {
  if (state === "pending")
    return (
      <Help title="Sin lector">
        <p>
          Esta planilla tiene un formato que Ferrebress <b>todavía no sabe leer</b>.
        </p>
        <p>
          Quedó guardada y se avisó en Anomalías. Se pide un lector nuevo y, cuando esté, la planilla{" "}
          <b>se importa sola</b>.
        </p>
      </Help>
    );
  if (state === "rejected")
    return (
      <Help title="Rechazada">
        Dos lectores dicen que pueden leerla, y no se sabe cuál es el bueno. Quedó en Anomalías para que se
        resuelva ahí.
      </Help>
    );
  return null;
};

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

// The tile and the name in a row inside the cell (not isLead: a flex cell is no table cell, and its
// rule under it would stop at its own height when another cell of the row is taller).
const Name = ({ list }: { list: SupplierList }): JSX.Element => (
  <TableCell>
    <div class={styles.lead}>
      <ListTile list={list} />
      <span class={local.nm}>
        <span class={text.row}>{list.supplier ?? "¿?"}</span>
        <span class={text.quieter}>{list.file}</span>
      </span>
    </div>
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

const isOnControl = (event: MouseEvent): boolean => (event.target as Element).closest("button") !== null;

const Row = ({ list }: { list: SupplierList }): JSX.Element => {
  const lists = useLists();
  return (
    <TableRow isOpen={list.state === "new"} onClick={(event) => isOnControl(event) || lists.tellState(list)}>
      <Name list={list} />
      <TableCell class={text.quiet}>{list.importedAt}</TableCell>
      <Products list={list} />
      <Vat vat={list.vat} />
      <TableCell>
        <ListStatePill state={list.state} /> <StateHelp state={list.state} />
      </TableCell>
    </TableRow>
  );
};

// One list per supplier, the last one imported, and the files waiting for a reader (P-12).
export const ListsTable = (): JSX.Element => {
  const lists = useLists().lists.value;
  return (
    <Table columns={columns} empty={!lists.length && <Empty icon="inbox" title="Ninguna lista vigente" />}>
      {lists.map((list) => (
        <Row key={list.file} list={list} />
      ))}
    </Table>
  );
};
