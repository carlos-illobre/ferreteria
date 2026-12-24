// CU-22 RF-PN-01 RF-PN-08: the open diagram on the computer, beside the list: the whole drawing fitted to the card, to
// move and zoom, with what can be done with it. A diagram someone else deleted stays faded under its notice.
import type { JSX } from "preact";
import { Card } from "@modules/ui-kit/client/ui/index";
import { changedText } from "../changedText";
import { useProcesses } from "../useProcesses";
import { DiagramDrawing } from "./DiagramDrawing";
import { DiagramButtons, EditButton } from "./DiagramButtons";
import styles from "./Viewer.module.css";

export const DiagramViewer = (): JSX.Element | null => {
  const store = useProcesses();
  const opened = store.opened.value;
  if (!opened) return <Card isFill />;
  return (
    <Card isFill class={styles.viewer}>
      <div key={`head-${opened.id}`} class={styles.head}>
        <div class={styles.titles}>
          <h2 class={styles.name}>{opened.name}</h2>
          {opened.description && <p class={styles.about}>{opened.description}</p>}
          <span class={styles.changed}>{changedText(opened)}</span>
        </div>
        <div class={styles.buttons}>
          <EditButton />
          <DiagramButtons variant="plain" />
        </div>
      </div>
      <DiagramDrawing class={styles.canvas ?? ""} />
    </Card>
  );
};
