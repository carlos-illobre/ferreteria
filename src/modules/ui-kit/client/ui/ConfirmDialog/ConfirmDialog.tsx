// Asks before going on. What can't be undone (isUsual off): the cursor starts on the way back, on the computer and on the
// phone, so a second Enter or tap in a hurry changes nothing. What is done all day (isUsual), to check it: the button is
// not red, and the cursor starts on it.
import type { ComponentChildren, JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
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
  isUsual?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ConfirmDialog = (props: ConfirmDialogProps): JSX.Element => {
  const { title, icon, backLabel = "Volver", isUsual, onClose } = props;
  const said = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const start = isUsual ? "[data-mark-start]" : "[data-cancel]";
    said.current?.closest("[role=dialog]")?.querySelector<HTMLElement>(start)?.focus();
  }, []);
  const look = isUsual
    ? ({ variant: "primary", "data-mark-start": "" } as const)
    : ({ variant: "dangerStrong", "data-shortcut-ask": "" } as const);
  const foot = (
    <OverlayFoot back={{ label: backLabel, onClick: onClose }}>
      <Button data-shortcut="window.main" {...look} icon={icon} onClick={props.onConfirm}>
        {props.confirmLabel}
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay title={title} icon={icon} isIconDesktopOnly width={440} foot={foot} onClose={onClose}>
      <div ref={said} class={`${text.body} ${styles.said}`}>
        {props.children}
      </div>
    </Overlay>
  );
};
