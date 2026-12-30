// CU-22 RF-PN-05 RF-PN-10 RF-PN-11 RF-PN-16: the editor on the phone, over the whole screen: «Listo», the name and
// whether it is saved, «Deshacer» and «Guardar» on top; the drawing, moved and zoomed with the fingers; «Agregar»
// below, with redo, the whole drawing and «Archivo» (bringing a file and «Bajar»). The buttons beside the chosen
// element are the canvas's, ≥ 44 px.
import { createPortal, type JSX } from "preact";
import { Button, Icon, type IconName, Menu, showToast } from "@modules/ui-kit/client/ui/index";
import { fileRefusalText } from "../fileRefusalText";
import { saidOff } from "@modules/ui-kit/client/ui/Button/saidOff";
import { editorStops } from "./editorStops";
import { useProcesses } from "../useProcesses";
import { useBringFile } from "./BringFile";
import { downloadItems } from "./DownloadMenu";
import { EditState } from "./EditState";
import { HeardNotice } from "./HeardNotice";
import { LazyCanvas } from "./LazyCanvas";
import styles from "./Editor.module.css";

const Top = (): JSX.Element => {
  const store = useProcesses();
  return (
    <div class={styles.top}>
      <Button variant="plain" size="sm" icon="check" onClick={store.finishEdit}>
        Listo
      </Button>
      <div class={styles.topTitle}>
        <span class={styles.topName}>{store.opened.value?.name}</span>
        <EditState class={styles.topState} />
      </div>
      <Button
        variant="plain"
        isIcon
        icon="undo-2"
        label="Deshacer"
        offWhy={store.canUndo.value ? null : editorStops.undo}
        onClick={() => store.canvas.current?.undo()}
      />
      <Button
        variant="primary"
        size="sm"
        offWhy={store.isDirty.value ? null : editorStops.save}
        isBusy={store.isSaving.value}
        onClick={() => void store.save()}
      >
        Guardar
      </Button>
    </div>
  );
};

interface FootButtonProps {
  icon: IconName;
  label: string;
  offWhy?: string | null;
  onClick: () => void;
}

const FootButton = ({ icon, label, offWhy, onClick }: FootButtonProps): JSX.Element => (
  <button type="button" class={styles.footButton} {...(offWhy ? saidOff(offWhy) : { onClick })}>
    <Icon name={icon} />
    {label}
  </button>
);

const Foot = (): JSX.Element => {
  const store = useProcesses();
  const canvas = store.canvas;
  return (
    <div class={styles.foot}>
      <button
        type="button"
        class={`${styles.footButton} ${styles.footAdd} ${store.placing.value ? styles.isOn : ""}`}
        onClick={() => (store.layer.value = "add")}
      >
        <Icon name="plus" />
        Agregar
      </button>
      <FootButton
        icon="redo-2"
        label="Rehacer"
        offWhy={store.canRedo.value ? null : editorStops.redo}
        onClick={() => canvas.current?.redo()}
      />
      <FootButton icon="maximize" label="Ver todo" onClick={() => canvas.current?.fit()} />
      <FootButton icon="folder-open" label="Archivo" onClick={() => (store.layer.value = "file")} />
    </div>
  );
};

const longLabels = ["Bajar el archivo BPMN", "Bajar la imagen PNG", "Bajar la imagen SVG"];

// «Archivo»: bring one in, or download what is on screen.
const FileSheet = (): JSX.Element => {
  const store = useProcesses();
  const pick = useBringFile();
  const name = store.opened.value?.name ?? "";
  const items = [
    {
      icon: "file-up" as const,
      label: "Traer de un archivo",
      sub: "Un archivo BPMN de otro programa",
      onClick: pick.open,
    },
    "separator" as const,
    ...downloadItems(store, name).map((item, index) => ({ ...item, label: longLabels[index] ?? item.label })),
  ];
  return (
    <>
      {pick.input}
      {store.layer.value === "file" && (
        <Menu
          anchor={document.body}
          title="Archivo"
          items={items}
          onClose={() => (store.layer.value = null)}
        />
      )}
    </>
  );
};

export const EditorPhone = (): JSX.Element | null => {
  const store = useProcesses();
  const opened = store.opened.value;
  if (!opened) return null;
  const placing = store.placing.value;
  return createPortal(
    <section class={styles.phone} role="dialog" aria-modal="true" aria-label={`Editar «${opened.name}»`}>
      <Top />
      <LazyCanvas
        xml={opened.xml}
        mode="edit"
        canvasRef={store.canvas}
        class={styles.phoneCanvas}
        onChange={store.changed}
        onRefusal={(refusal) => void showToast({ text: fileRefusalText(refusal), icon: "circle-alert" })}
      >
        {placing && (
          <span key={placing} class={styles.phoneHint}>{`Tocá dónde va: ${placing.toLowerCase()}`}</span>
        )}
        <HeardNotice />
      </LazyCanvas>
      <Foot />
      <FileSheet />
    </section>,
    document.body,
  );
};
