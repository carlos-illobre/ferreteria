// CU-22 RF-PN-07 RF-PN-09 RF-PN-10 RF-PN-12: what can be done with the open diagram, each only with its permission:
// its versions, «Bajar», «Actualizar los datos» and «Borrar»; «Editar» is the screen's main button.
import type { JSX } from "preact";
import { Button } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import type { OpenDiagram } from "../processesTypes";
import { useProcesses } from "../useProcesses";
import { DownloadMenu } from "./DownloadMenu";

// The open diagram while it still exists (someone else may have just deleted it).
export const useStillOpen = (): OpenDiagram | null => {
  const store = useProcesses();
  return store.heard.value?.kind === "deleted" ? null : store.opened.value;
};

const RemoveButton = ({ id }: { id: string }): JSX.Element | null => {
  const store = useProcesses();
  const row = store.diagrams.value.find((one) => one.id === id);
  if (!canDo("processes.delete") || !row) return null;
  return (
    <Button
      variant="danger"
      size="sm"
      icon="trash-2"
      data-more
      data-danger
      data-shortcut="processes.delete"
      onClick={() => store.remove(row)}
    >
      Borrar
    </Button>
  );
};

export const DiagramButtons = ({ variant }: { variant: "plain" | "soft" }): JSX.Element | null => {
  const store = useProcesses();
  const opened = useStillOpen();
  if (!opened) return null;
  return (
    <>
      <Button
        variant={variant}
        size="sm"
        icon="history"
        data-more
        onClick={() => (store.layer.value = "versions")}
      >
        Versiones
      </Button>
      <DownloadMenu variant={variant} />
      {canDo("processes.edit") && (
        <Button
          variant={variant}
          size="sm"
          icon="pencil"
          data-more
          onClick={() => (store.layer.value = "rename")}
        >
          Actualizar los datos
        </Button>
      )}
      <RemoveButton id={opened.id} />
    </>
  );
};

// «Editar»: with «Cambiar procesos», for a diagram still there whose drawing could be read (S6 UI-3).
export const isEditable = (opened: OpenDiagram | null): boolean =>
  canDo("processes.edit") && opened !== null && opened.isUnreadable !== true;

export const EditButton = ({ isBlock = false }: { isBlock?: boolean }): JSX.Element | null => {
  const store = useProcesses();
  if (!isEditable(useStillOpen())) return null;
  return (
    <Button
      variant="primary"
      size={isBlock ? "lg" : "md"}
      isBlock={isBlock}
      icon="pen-line"
      data-shortcut="processes.main"
      onClick={store.startEdit}
    >
      Editar
    </Button>
  );
};
