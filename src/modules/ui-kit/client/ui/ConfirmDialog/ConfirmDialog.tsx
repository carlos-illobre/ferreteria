// Asks before something that can't be undone: the cursor starts on the way back, on the computer and on the phone, so
// a second Enter or tap in a hurry changes nothing.
import type { ComponentChildren, JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import text from "../../theme/text.module.css";
import { Button } from "../Button/Button";
import type { IconName } from "../Icon/Icon";
import { Overlay } from "../Overlay/Overlay";
import { OverlayFoot } from "../Overlay/OverlayFoot";
import styles from "./ConfirmDialog.module.css";

export interface ConfirmDialogProps {
  title: string;
  icon: IconName;
  // What happens if they go on.
  children: ComponentChildren;
  confirmLabel: string;
  backLabel?: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const ConfirmDialog = (props: ConfirmDialogProps): JSX.Element => {
  const { title, icon, backLabel = "Volver", onClose } = props;
  const said = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    said.current?.closest("[role=dialog]")?.querySelector<HTMLElement>("[data-cancel]")?.focus();
  }, []);
  const foot = (
    <OverlayFoot back={{ label: backLabel, onClick: onClose }}>
      <Button
        data-shortcut="window.main"
        data-shortcut-ask
        variant="dangerStrong"
        icon={icon}
        onClick={props.onConfirm}
      >
        {props.confirmLabel}
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay title={title} icon={icon} isIconDesktopOnly width={440} foot={foot} onClose={onClose}>
      <p ref={said} class={`${text.body} ${styles.said}`}>
        {props.children}
      </p>
    </Overlay>
  );
};
