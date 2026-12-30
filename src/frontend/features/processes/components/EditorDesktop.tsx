// CU-22 RF-PN-05 RF-PN-06 RF-PN-11 RF-PN-17: the editor on the computer, the diagram's name as the screen's title.
// Beside the title, bringing a file and «Bajar»; on top of the drawing, undo and redo, whether it is saved, «Listo»
// and «Guardar»; on the left, «Agregar». The canvas draws the buttons beside the chosen element.
import type { JSX } from "preact";
import { Button, Card, Fill, Help, useScreenTitle } from "@modules/ui-kit/client/ui/index";
import { fileRefusalText } from "../fileRefusalText";
import { editorStops } from "./editorStops";
import { useProcesses } from "../useProcesses";
import { AddRail } from "./AddElements";
import { BringFileButton } from "./BringFile";
import { DownloadMenu } from "./DownloadMenu";
import { EditState } from "./EditState";
import { HeardNotice } from "./HeardNotice";
import { LazyCanvas } from "./LazyCanvas";
import { showToast } from "@modules/ui-kit/client/ui/index";
import { ZoomButtons } from "./ZoomButtons";
import styles from "./Editor.module.css";

const EditHelp = (): JSX.Element => (
  <Help title="Cómo se dibuja" width={380} label="Cómo se dibuja un diagrama">
    <p>
      Elegí algo en <b>Agregar</b> y tocá dónde va. Con un paso elegido, los botones de al lado agregan el
      siguiente ya conectado, le cambian el tipo, le escriben el nombre o lo borran.
    </p>
    <p>
      Para unir dos pasos, arrastrá desde el botón de conectar hasta el otro. Las flechas se acomodan solas.
    </p>
    <p>
      <b>Traer de un archivo</b> reemplaza el dibujo por el de un archivo BPMN de otro programa; se puede
      deshacer. Nada queda hasta que tocás <b>Guardar</b>.
    </p>
  </Help>
);

const History = (): JSX.Element => {
  const store = useProcesses();
  const canvas = store.canvas;
  return (
    <>
      <Button
        variant="plain"
        size="sm"
        icon="undo-2"
        offWhy={store.canUndo.value ? null : editorStops.undo}
        onClick={() => canvas.current?.undo()}
      >
        Deshacer
      </Button>
      <Button
        variant="plain"
        size="sm"
        icon="redo-2"
        offWhy={store.canRedo.value ? null : editorStops.redo}
        onClick={() => canvas.current?.redo()}
      >
        Rehacer
      </Button>
    </>
  );
};

const Bar = (): JSX.Element => {
  const store = useProcesses();
  const placing = store.placing.value;
  return (
    <div class={styles.bar}>
      <History />
      <span class={styles.rule} />
      <span class={styles.hint}>
        {placing && (
          <span
            key={placing}
            class={styles.placing}
          >{`Tocá en el dibujo dónde va: ${placing.toLowerCase()}.`}</span>
        )}
      </span>
      <EditState />
      <Button variant="plain" icon="check" onClick={store.finishEdit}>
        Listo
      </Button>
      <Button
        variant="primary"
        icon="save"
        data-shortcut="processes.main"
        offWhy={store.isDirty.value ? null : editorStops.save}
        isBusy={store.isSaving.value}
        onClick={() => void store.save()}
      >
        Guardar
      </Button>
    </div>
  );
};

export const EditorDesktop = (): JSX.Element | null => {
  const store = useProcesses();
  const opened = store.opened.value;
  useScreenTitle(opened?.name ?? null);
  if (!opened) return null;
  return (
    <>
      <Fill name="head-more">
        <BringFileButton />
        <DownloadMenu />
        <EditHelp />
      </Fill>
      <Card isFill class={styles.editor}>
        <Bar />
        <div class={styles.body}>
          <AddRail />
          <LazyCanvas
            xml={opened.xml}
            mode="edit"
            canvasRef={store.canvas}
            class={styles.canvas}
            onChange={store.changed}
            onRefusal={(refusal) => void showToast({ text: fileRefusalText(refusal), icon: "circle-alert" })}
          >
            <HeardNotice />
            <ZoomButtons />
          </LazyCanvas>
        </div>
      </Card>
    </>
  );
};
