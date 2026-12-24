// CU-22 RF-PN-01 RF-PN-16: Procesos on the phone: the diagrams with «Nuevo diagrama» at hand; one opens in its page,
// and the editor over the whole screen.
import type { JSX } from "preact";
import { ActionBar, Button, Stack } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { useProcesses } from "../useProcesses";
import { AddSheet } from "./AddElements";
import { DiagramList, FirstDiagram } from "./DiagramList";
import { DiagramPage } from "./DiagramPage";
import { EditorPhone } from "./EditorPhone";
import styles from "./Phone.module.css";

export const ProcessesPhone = (): JSX.Element => {
  const store = useProcesses();
  const hasAny = store.diagrams.value.length > 0;
  return (
    <Stack>
      {hasAny ? <DiagramList /> : <FirstDiagram />}
      {canDo("processes.edit") && (
        <ActionBar>
          <Button
            variant="primary"
            size="lg"
            icon="plus"
            class={styles.grow}
            onClick={() => (store.layer.value = "new")}
          >
            Nuevo diagrama
          </Button>
        </ActionBar>
      )}
      {store.isEditing.value ? <EditorPhone /> : store.isPageOpen.value && <DiagramPage />}
      <AddSheet />
    </Stack>
  );
};
