// CU-20 «desconectar» ADR-0048 §3 RF-US-29: asked first; then confirming who acts. The copies in Drive stay.
import type { JSX } from "preact";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { useBackup } from "../useBackup";
import text from "@modules/ui-kit/client/theme/text.module.css";

export const DisconnectDialog = (): JSX.Element => {
  const store = useBackup();
  const close = (): void => {
    store.isAsking.value = false;
  };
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
      title="Desconectar Google Drive"
      icon="cloud-off"
      isIconDesktopOnly
      foot={foot}
      width={440}
      onClose={close}
    >
      <p class={text.body}>Se dejan de hacer copias en Drive. Las que están quedan.</p>
    </Overlay>
  );
};
