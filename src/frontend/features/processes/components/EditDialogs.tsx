// CU-22 RF-PN-06 RF-PN-08 RF-PN-11: the questions of the editor: leaving with unsaved changes, someone else saved first
// (nothing is merged: one's own goes to a copy, or what was saved is shown), and a file that could not be brought in.
import type { JSX } from "preact";
import { Button, DecisionButtons, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { useProcesses } from "../useProcesses";
import { useBringFile } from "./BringFile";
import text from "@modules/ui-kit/client/theme/text.module.css";

const LeaveDialog = (): JSX.Element => {
  const store = useProcesses();
  const stay = (): void => {
    store.layer.value = null;
  };
  const foot = (
    <OverlayFoot back={{ label: "Seguir editando", onClick: stay }}>
      <Button
        data-shortcut="window.main"
        data-shortcut-ask
        variant="dangerStrong"
        icon="log-out"
        onClick={store.leave}
      >
        Salir sin guardar
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay
      title="¿Salir sin guardar los cambios?"
      icon="circle-alert"
      isIconDesktopOnly
      foot={foot}
      width={460}
      onClose={stay}
    >
      <p class={text.body}>Lo que cambiaste desde la última vez que guardaste se pierde.</p>
    </Overlay>
  );
};

const ConflictDialog = (): JSX.Element => {
  const store = useProcesses();
  const foot = (
    <DecisionButtons
      mainLabel="Guardar el mío como copia"
      mainIcon="save"
      otherLabel="Ver cómo quedó"
      isWide={store.isPhone}
      isBusy={store.isSaving.value}
      mainShortcut="window.main"
      otherShortcut="processes.seeOutcome"
      onMain={() => void store.saveAsCopy()}
      onOther={() => void store.seeLatest()}
    />
  );
  return (
    <Overlay
      title="Otra persona guardó este diagrama mientras lo cambiabas."
      icon="refresh-cw"
      isIconDesktopOnly
      isFootStacked
      foot={foot}
      width={480}
      onClose={() => (store.layer.value = null)}
    >
      <p class={text.body}>
        {`Los cambios no se mezclan. Podés guardar lo tuyo como otro diagrama, «${store.opened.value?.name ?? ""} (copia)», o dejarlo y ver lo que guardó la otra persona.`}
      </p>
    </Overlay>
  );
};

const RefusedDialog = (): JSX.Element => {
  const store = useProcesses();
  const pick = useBringFile();
  const close = (): void => {
    store.layer.value = null;
  };
  const foot = (
    <OverlayFoot back={{ label: "Cerrar", onClick: close }}>
      <Button data-shortcut="window.main" variant="soft" icon="file-up" onClick={pick.open}>
        Elegir otro archivo
      </Button>
      {pick.input}
    </OverlayFoot>
  );
  return (
    <Overlay
      title="No se pudo traer el archivo"
      subtitle="El dibujo quedó como estaba"
      icon="circle-x"
      isIconDesktopOnly
      foot={foot}
      width={480}
      onClose={close}
    >
      <p class={text.body}>{store.refusal.value}</p>
    </Overlay>
  );
};

export const EditDialogs = (): JSX.Element | null => {
  const layer = useProcesses().layer.value;
  if (layer === "leave") return <LeaveDialog />;
  if (layer === "conflict") return <ConflictDialog />;
  if (layer === "refused") return <RefusedDialog />;
  return null;
};
