// CU-04 RF-LP-01 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Columns, GroupHead, Help, Toolbar } from "@modules/ui-kit/client/ui/index";
import { useLists } from "../useLists";
import { DropZone } from "./DropZone";
import { ListsTable } from "./ListsTable";
import { PastImports } from "./PastImports";
import { SummarySide } from "./SummarySide";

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

// The file goes in at the top; the lists in force and the past imports under it (both scroll when the
// files waiting for a parser make the lists long); what the last one
// changed on the right.
export const ListsDesktop = (): JSX.Element => (
  <Columns
    side={<SummarySide />}
    sideWidth="clamp(320px, 26vw, 380px)"
    mainRows="auto auto minmax(0, max-content) minmax(150px, 1fr)"
  >
    <DropZone />
    <Tools />
    <ListsTable />
    <PastImports />
  </Columns>
);
