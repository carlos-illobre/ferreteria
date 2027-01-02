// CU-04 RF-LP-01 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { countText } from "@modules/es-ar/shared/countText";
import { Columns, GroupHead, Help, Toolbar } from "@modules/ui-kit/client/ui/index";
import { useLists } from "../useLists";
import { DropZone } from "./DropZone";
import { ListsTable } from "./ListsTable";
import { PastImports } from "./PastImports";
import { SummarySide } from "./SummarySide";
import { UnfinishedSheets } from "./UnfinishedSheets";
import styles from "./ListsDesktop.module.css";

const Tools = (): JSX.Element => {
  const lists = useLists();
  const total = countText(lists.productCount.value, "producto", { hasThousands: true });
  return (
    <Toolbar count={lists.lists.value.length ? `${total} en total` : undefined}>
      <GroupHead isFlush>Listas vigentes</GroupHead>
      <Help title="Las listas vigentes">
        <p>Una lista por proveedor: la última que se importó.</p>
        <p>
          Los productos que no vienen en la lista nueva quedan <b>discontinuados</b>: no se borran, pero se
          marcan.
        </p>
      </Help>
    </Toolbar>
  );
};

// RF-VP-31: whoever only sees the sheets has the lists, and nothing to import with.
const SeenLists = (): JSX.Element => (
  <Columns side={null} mainRows="auto minmax(0, max-content) minmax(0, 1fr)">
    <Tools />
    <ListsTable />
  </Columns>
);

const usualRows = "auto auto minmax(0, max-content) minmax(150px, 1fr)";
// «Sin terminar» takes what it needs, and the lists keep their height.
const longRows = "auto auto auto minmax(190px, max-content) minmax(150px, 1fr)";

// The file goes in at the top; the lists in force and the past imports under it (both scroll when the
// files waiting for a parser make the lists long); what the last one
// changed on the right.
const ImportedLists = (): JSX.Element => {
  const hasUnfinished = useLists().unfinished.value.length > 0;
  return (
    <Columns
      side={<SummarySide />}
      sideWidth="clamp(320px, 26vw, 380px)"
      mainRows={hasUnfinished ? longRows : usualRows}
      class={hasUnfinished ? styles.hasUnfinished : styles.lists}
      canStack
    >
      <DropZone />
      {hasUnfinished && <UnfinishedSheets />}
      <Tools />
      <ListsTable />
      <PastImports />
    </Columns>
  );
};

export const ListsDesktop = (): JSX.Element => (canDo("lists.import") ? <ImportedLists /> : <SeenLists />);
