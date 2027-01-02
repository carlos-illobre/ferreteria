// CU-20 «desconectar» ADR-0048 §3 RF-US-29: asked first; then confirming who acts. The copies in Drive stay.
import type { JSX } from "preact";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { driveName } from "@shared/backup/driveSlots";
import { useBackup } from "../useBackup";
import text from "@modules/ui-kit/client/theme/text.module.css";

export const DisconnectDialog = (): JSX.Element => {
  const store = useBackup();
  const close = (): void => {
    store.asking.value = null;
  };
  const { drives } = store.data.value;
  const isLast = !drives.some(({ slot, isConnected }) => isConnected && slot !== store.asking.value);
  const foot = (
    <OverlayFoot back={{ onClick: close }}>
      <Button
        data-shortcut="window.main"
        data-shortcut-ask
        variant="dangerStrong"
        icon="cloud-off"
        isBusy={store.isDisconnecting.value}
        onClick={() => void store.disconnect()}
      >
        Desconectar
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay
      title={`Desconectar ${driveName(Number(store.asking.value))}`}
      icon="cloud-off"
      isIconDesktopOnly
      foot={foot}
      width={440}
      onClose={close}
    >
      <p class={text.body}>
        {isLast
          ? "Es el único conectado: se dejan de hacer copias. Las que están quedan."
          : "Ahí no se guardan más copias. Las que están quedan, y los otros Google Drive siguen igual."}
      </p>
    </Overlay>
  );
};
