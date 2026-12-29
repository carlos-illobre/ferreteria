// CU-28 RF-CR-05 RF-US-29: disconnecting the business Gmail asks first: what stops, and that the copies go on.
import type { JSX } from "preact";
import { Button, Notice, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { useGmail } from "../useGmail";
import styles from "./SecretDialogs.module.css";

export const DisconnectGmailDialog = (): JSX.Element => {
  const store = useGmail();
  const foot = (
    <OverlayFoot back={{ label: "Cancelar", onClick: store.close }}>
      <Button
        data-shortcut="window.main"
        data-shortcut-ask
        variant="dangerStrong"
        icon="cloud-off"
        isBusy={store.isBusy.value}
        onClick={() => void store.disconnect()}
      >
        Desconectar
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay
      title="Desconectar el Gmail del negocio"
      icon="cloud-off"
      isIconDesktopOnly
      foot={foot}
      width={440}
      onClose={store.close}
    >
      <div class={styles.body}>
        <p class={text.body}>
          No salen más correos hasta conectarlo de nuevo. Los recibos se imprimen o se descargan, y las copias
          en Google Drive siguen. Todos los que pueden ver las claves reciben un aviso.
        </p>
        <Notice tone="info" icon="fingerprint" isInline>
          Para desconectarlo te pedimos que confirmes que sos vos.
        </Notice>
      </div>
    </Overlay>
  );
};
