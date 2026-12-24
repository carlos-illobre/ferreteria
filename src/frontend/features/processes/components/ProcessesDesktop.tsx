// CU-22 RF-PN-01: Procesos on the computer: the diagrams on the left and the open one beside them; the editor takes
// the whole screen. With none, the invitation to draw the first.
import type { JSX } from "preact";
import { Card, Columns } from "@modules/ui-kit/client/ui/index";
import { useProcesses } from "../useProcesses";
import { DiagramList, FirstDiagram } from "./DiagramList";
import { DiagramViewer } from "./DiagramViewer";
import { EditorDesktop } from "./EditorDesktop";
import { ProcessesHeadActions } from "./ProcessesHeadActions";
import styles from "./Layout.module.css";

export const ProcessesDesktop = (): JSX.Element => {
  const store = useProcesses();
  if (store.isEditing.value) return <EditorDesktop />;
  return (
    <>
      <ProcessesHeadActions />
      {store.diagrams.value.length ? (
        <Columns
          side={<DiagramList class={styles.side} />}
          sideWidth="380px"
          isSideFirst
          gap="s5"
          class={styles.processes}
        >
          <DiagramViewer />
        </Columns>
      ) : (
        <Card isFill class={styles.alone}>
          <FirstDiagram />
        </Card>
      )}
    </>
  );
};
