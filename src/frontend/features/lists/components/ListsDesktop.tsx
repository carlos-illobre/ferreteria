// CU-04 RF-LP-01 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { Empty, GroupHead, Help } from "@lib/ui/index";
import { formatThousands } from "@lib/format/formatThousands";
import { useLists } from "../useLists";
import { DropZone } from "./DropZone";
import { ListsTable } from "./ListsTable";
import { PastImports } from "./PastImports";
import { SummarySide } from "./SummarySide";
import text from "./listsText.module.css";
import styles from "./ListsDesktop.module.css";

const Tools = (): JSX.Element => {
  const lists = useLists().lists.value;
  const total = lists.reduce((sum, list) => sum + list.productCount, 0);
  return (
    <div class={styles.tools}>
      <GroupHead class={styles.flush}>Listas vigentes</GroupHead>
      <Help title="Las listas vigentes">
        <p>Una lista por proveedor: la última que se importó.</p>
        <p>
          Los productos que no vienen en la lista nueva quedan <b>discontinuados</b>: no se borran, pero se
          marcan.
        </p>
      </Help>
      <span class={`${text.quiet} ${styles.count}`}>
        {lists.length ? `${formatThousands(total)} productos en total` : ""}
      </span>
    </div>
  );
};

const NoLists = (): JSX.Element => (
  <div class={styles.noLists}>
    <Empty icon="inbox" title="Ninguna lista vigente" />
  </div>
);

// The file goes in at the top; the lists in force and the past imports under it; what the last one
// changed on the right (docs/ux/maqueta/desktop/lists).
export const ListsDesktop = (): JSX.Element => (
  <div class={styles.ls}>
    <div class={styles.left}>
      <DropZone />
      <Tools />
      {useLists().lists.value.length ? <ListsTable /> : <NoLists />}
      <PastImports />
    </div>
    <SummarySide />
  </div>
);
