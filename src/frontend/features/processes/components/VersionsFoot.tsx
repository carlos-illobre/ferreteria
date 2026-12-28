// CU-22 RF-PN-07 RF-PN-12: the foot of «Versiones»: «Cerrar» (on the phone, back to the list once one is open) and,
// with «Cambiar procesos», «Volver a esta versión».
import type { JSX } from "preact";
import { Button, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import type { VersionRow } from "@shared/processes/types";
import { useProcesses } from "../useProcesses";

const RestoreButton = ({ chosen }: { chosen: VersionRow | null }): JSX.Element | null => {
  const store = useProcesses();
  if (!chosen || !canDo("processes.edit")) return null;
  return (
    <Button
      data-shortcut="window.main"
      data-shortcut-ask
      variant="primary"
      icon="rotate-ccw"
      onClick={() => void store.restore(chosen)}
    >
      Volver a esta versión
    </Button>
  );
};

export const VersionsFoot = ({
  chosen,
  onBack,
}: {
  chosen: VersionRow | null;
  onBack: (() => void) | null;
}): JSX.Element => {
  const store = useProcesses();
  const close = (): void => {
    store.layer.value = null;
  };
  const back = onBack ? { label: "Ver las otras", onClick: onBack } : { label: "Cerrar", onClick: close };
  return (
    <OverlayFoot back={back}>
      <RestoreButton chosen={chosen} />
    </OverlayFoot>
  );
};
