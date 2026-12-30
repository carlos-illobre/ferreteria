// Asks before going on. What can't be undone (isUsual off): the cursor starts on the way back, on the computer and on the
// phone, so a second Enter or tap in a hurry changes nothing. What is done all day (isUsual), to check it: the button is
// not red, and the cursor starts on it.
import type { ComponentChildren, JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import text from "../../theme/text.module.css";
import { Button, type ButtonProps } from "../Button/Button";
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
  // Something usual that was not asked for just now: it starts on the way back all the same.
  startsBack?: boolean;
  onClose: () => void;
  // A click outside of it, when it is not onClose too.
  onOutside?: () => void;
  onConfirm: () => void;
}

const lookOf = (isUsual: boolean | undefined, isStart: boolean): Partial<ButtonProps> =>
  isUsual
    ? { variant: "primary", "data-mark-start": isStart ? "" : undefined }
    : { variant: "dangerStrong", "data-shortcut-ask": "" };

export const ConfirmDialog = (props: ConfirmDialogProps): JSX.Element => {
  const { title, icon, backLabel = "Volver", isUsual, startsBack, onClose } = props;
  const isOnConfirm = isUsual === true && !startsBack;
  const said = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const start = isOnConfirm ? "[data-mark-start]" : "[data-cancel]";
    said.current?.closest("[role=dialog]")?.querySelector<HTMLElement>(start)?.focus();
  }, []);
  const foot = (
    <OverlayFoot back={{ label: backLabel, isStart: startsBack === true, onClick: onClose }}>
      <Button
        data-shortcut="window.main"
        {...lookOf(isUsual, isOnConfirm)}
        icon={icon}
        onClick={props.onConfirm}
      >
        {props.confirmLabel}
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay
      title={title}
      icon={icon}
      isIconDesktopOnly
      width={440}
      foot={foot}
      onClose={onClose}
      onOutside={props.onOutside}
    >
      <div ref={said} class={`${text.body} ${styles.said}`}>
        {props.children}
      </div>
    </Overlay>
  );
};
