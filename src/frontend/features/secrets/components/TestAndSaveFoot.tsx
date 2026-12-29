// ADR-0049 §3.5: the foot of the windows whose value is tried before it is kept: «Cancelar» and «Probar y guardar».
import type { JSX } from "preact";
import { Button, OverlayFoot } from "@modules/ui-kit/client/ui/index";

export interface TestAndSaveFootProps {
  canSave: boolean;
  isSaving: boolean;
  onSave: () => void;
  onClose: () => void;
}

export const TestAndSaveFoot = (props: TestAndSaveFootProps): JSX.Element => (
  <OverlayFoot back={{ label: "Cancelar", onClick: props.onClose }}>
    <Button
      data-shortcut="window.main"
      variant="primary"
      icon="shield-check"
      isDisabled={!props.canSave}
      isBusy={props.isSaving}
      onClick={props.onSave}
    >
      {props.isSaving ? "Probando…" : "Probar y guardar"}
    </Button>
  </OverlayFoot>
);
