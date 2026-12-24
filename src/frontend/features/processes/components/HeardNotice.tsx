// CU-22 RF-PN-08: someone else saved or deleted the open diagram, said at once over the drawing. Whoever only looks
// already sees the new drawing; whoever edits keeps going («Guardar» then asks what to do), or keeps theirs as a copy
// when it was deleted.
import type { JSX } from "preact";
import { Button, Notice } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { useProcesses } from "../useProcesses";
import styles from "./Viewer.module.css";

const SavedAction = (): JSX.Element | null => {
  const store = useProcesses();
  if (store.isEditing.value) return null;
  return (
    <Button
      variant="plain"
      size="sm"
      icon="x"
      isIcon
      label="Cerrar el aviso"
      onClick={() => (store.heard.value = null)}
    />
  );
};

const Action = (): JSX.Element | null => {
  const store = useProcesses();
  if (store.heard.value?.kind === "saved") return <SavedAction />;
  if (store.isEditing.value && canDo("processes.edit"))
    return (
      <Button
        variant="soft"
        size="sm"
        icon="save"
        isBusy={store.isSaving.value}
        onClick={() => void store.saveAsCopy()}
      >
        Guardar el mío como copia
      </Button>
    );
  return (
    <Button variant="soft" size="sm" onClick={() => void store.dropGone()}>
      Cerrar
    </Button>
  );
};

export const HeardNotice = (): JSX.Element | null => {
  const heard = useProcesses().heard.value;
  if (!heard) return null;
  const isSaved = heard.kind === "saved";
  return (
    <Notice
      key={heard.kind}
      tone={isSaved ? "info" : "error"}
      icon={isSaved ? "refresh-cw" : "trash-2"}
      class={styles.heard}
      action={<Action />}
    >
      {isSaved ? `${heard.by} guardó cambios en este diagrama.` : `${heard.by} borró este diagrama.`}
    </Notice>
  );
};
