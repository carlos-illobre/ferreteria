// CU-01 RF-US-01 RF-US-35: taking someone's access away asks first; the cursor starts on «Volver», on the computer and
// on the phone.
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./UsersCard.module.css";

export interface RemoveUserDialogProps {
  email: string;
  onClose: () => void;
  onRemove: () => void;
}

export const RemoveUserDialog = ({ email, onClose, onRemove }: RemoveUserDialogProps): JSX.Element => {
  const said = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    said.current?.closest("[role=dialog]")?.querySelector<HTMLElement>("[data-cancel]")?.focus();
  }, []);
  return (
    <Overlay
      title="¿Quitar el acceso?"
      icon="user-minus"
      isIconDesktopOnly
      width={440}
      foot={
        <OverlayFoot back={{ label: "Volver", onClick: onClose }}>
          <Button
            data-shortcut="window.main"
            data-shortcut-ask
            variant="dangerStrong"
            icon="user-minus"
            onClick={onRemove}
          >
            Quitar el acceso
          </Button>
        </OverlayFoot>
      }
      onClose={onClose}
    >
      <p ref={said} class={`${text.body} ${styles.whole}`}>
        <b>{email}</b> ya no va a poder entrar y se le cierra lo que tenga abierto; lo que hizo queda
        guardado.
      </p>
    </Overlay>
  );
};
