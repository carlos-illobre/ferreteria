// RF-CF-27: how to renew a key before it expires, or get a new one once it did, with the button that opens the window
// to replace it. One no longer in GitHub's list cannot be renewed: the steps of a new one are a tap away.
import type { JSX } from "preact";
import { Button, Disclosure, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import type { SecretShown } from "@shared/secrets/types";
import { secretLooks } from "../secretLooks";
import { NewKeySteps, RenewSteps } from "./RenewSteps";
import styles from "./SecretDialogs.module.css";

export interface RenewSecretDialogProps {
  secret: SecretShown;
  repo: string | null;
  onReplace: () => void;
  onClose: () => void;
}

export const RenewSecretDialog = ({
  secret,
  repo,
  onReplace,
  onClose,
}: RenewSecretDialogProps): JSX.Element => {
  const { what } = secretLooks[secret.id];
  const foot = (
    <OverlayFoot back={{ label: "Cerrar", onClick: onClose }}>
      <Button data-shortcut="window.main" variant="primary" icon="refresh-cw" onClick={onReplace}>
        Reemplazar
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay
      title={`Renovar la ${what}`}
      icon="key-round"
      isIconDesktopOnly
      foot={foot}
      width={520}
      onClose={onClose}
    >
      <div class={styles.body}>
        {secret.expiry?.stage === "past" ? (
          <NewKeySteps repo={repo} />
        ) : (
          <>
            <RenewSteps />
            <Disclosure summary="¿No está en la lista de GitHub? Creá una nueva">
              <NewKeySteps repo={repo} />
            </Disclosure>
          </>
        )}
      </div>
    </Overlay>
  );
};
