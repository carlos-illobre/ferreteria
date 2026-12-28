// CU-22 RF-PN-01 RF-PN-12: the diagrams, the last changed first: name, description and who changed it and when. On the
// computer the open one is marked; on the phone each opens its page. With none, the invitation to draw the first.
import type { JSX } from "preact";
import { Button, Empty, Icon, List, ListItem, Tile, useViewport } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import type { DiagramRow } from "@shared/processes/types";
import { changedText } from "../changedText";
import { useProcesses } from "../useProcesses";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./DiagramList.module.css";

const DiagramItem = ({ row, isOpen }: { row: DiagramRow; isOpen: boolean }): JSX.Element => {
  const store = useProcesses();
  return (
    <ListItem
      lead={<Tile icon="workflow" tone={isOpen ? "brand" : "muted"} />}
      isOpen={isOpen}
      hasChevron={store.isPhone}
      onClick={() => void store.open(row.id)}
    >
      <span class={text.row}>{row.name}</span>
      {row.description && <span class={`${text.quiet} ${styles.detail}`}>{row.description}</span>}
      <span class={styles.changed}>
        <Icon name="clock" size="s" />
        {changedText(row)}
      </span>
    </ListItem>
  );
};

// RF-PN-01: the invitation; «Nuevo diagrama» only for whoever may make one.
export const FirstDiagram = (): JSX.Element => {
  const store = useProcesses();
  const isPhone = useViewport().isPhone.value;
  return (
    <Empty
      icon="workflow"
      iconSize="xl"
      badgeMotion="pop"
      title="Todavía no hay diagramas"
      class={styles.first}
    >
      <p class={text.quiet}>
        Dibujá el primer proceso del negocio: cómo se vende, cómo se pide a un proveedor o cómo se recibe la
        mercadería.
      </p>
      {!isPhone && canDo("processes.edit") && (
        <Button
          variant="primary"
          size="lg"
          icon="plus"
          data-shortcut="processes.new"
          onClick={() => (store.layer.value = "new")}
        >
          Nuevo diagrama
        </Button>
      )}
    </Empty>
  );
};

export const DiagramList = ({ class: className }: { class?: string | undefined }): JSX.Element => {
  const store = useProcesses();
  return (
    <List class={className}>
      {store.diagrams.value.map((row) => (
        <DiagramItem key={row.id} row={row} isOpen={!store.isPhone && row.id === store.openId.value} />
      ))}
    </List>
  );
};
