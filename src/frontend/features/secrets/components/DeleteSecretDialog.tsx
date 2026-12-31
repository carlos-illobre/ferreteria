// RF-CF-16 ADR-0049 §3.3 §3.4 RF-US-29: deleting a key asks first, then confirming who acts; everyone with the
// permission gets a notice.
import type { JSX } from "preact";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { secretLooks } from "../secretLooks";
import type { SecretId } from "@shared/secrets/secretCatalog";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SecretDialogs.module.css";

export interface DeleteSecretDialogProps {
  id: SecretId;
  // A key of the photos of another provider than the one in use: nothing stops without it.
  isUnused: boolean;
  isDeleting: boolean;
  onDelete: () => void;
  onClose: () => void;
}

export const DeleteSecretDialog = ({
  id,
  isUnused,
  isDeleting,
  onDelete,
  onClose,
}: DeleteSecretDialogProps): JSX.Element => {
  const look = secretLooks[id];
  const foot = (
    <OverlayFoot back={{ label: "Cancelar", onClick: onClose }}>
      <Button
        data-shortcut="window.main"
        data-shortcut-ask
        variant="dangerStrong"
        icon="trash-2"
        isBusy={isDeleting}
        onClick={onDelete}
      >
        Borrar
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay
      title={`Borrar la ${look.what}`}
      icon="trash-2"
      isIconDesktopOnly
      foot={foot}
      width={440}
      onClose={onClose}
    >
      <div class={styles.body}>
        <p class={text.body}>{isUnused ? "No se usa: todo sigue andando igual." : look.without}</p>
      </div>
    </Overlay>
  );
};
