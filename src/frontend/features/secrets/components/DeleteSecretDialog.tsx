// RF-CF-16 ADR-0049 §3.3 §3.4 RF-US-29: deleting a key asks first, then confirming who acts; everyone with the
// permission gets a notice.
import type { JSX } from "preact";
import { Button, Notice, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { secretLooks } from "../secretLooks";
import type { SecretId } from "@shared/secrets/secretCatalog";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SecretDialogs.module.css";

export interface DeleteSecretDialogProps {
  id: SecretId;
  isDeleting: boolean;
  onDelete: () => void;
  onClose: () => void;
}

export const DeleteSecretDialog = ({
  id,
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
        <p class={text.body}>{look.without} Todos los que pueden ver las claves reciben un aviso.</p>
        <Notice tone="info" icon="fingerprint" isInline>
          Para borrarla te pedimos que confirmes que sos vos.
        </Notice>
      </div>
    </Overlay>
  );
};
