// The desktop form of Overlay: a centered window over a backdrop.
import { createPortal, type JSX } from "preact";
import type { OverlayFormProps } from "./overlayProps";
import { OverlayHead } from "./OverlayHead";
import { useEnter } from "./useEnter";
import { useOverlayLayer } from "./useOverlayLayer";
import { MoreBelow } from "../MoreBelow/MoreBelow";
import styles from "./Dialog.module.css";

const sizeOf = (width: number | undefined): { "--width": string } | undefined =>
  width ? { "--width": `${width}px` } : undefined;

export const Dialog = ({
  title = "",
  children,
  foot,
  closeLabel = "Cerrar",
  width,
  onClose,
  onOutside,
  ...head
}: OverlayFormProps): JSX.Element => {
  const { isIn, ref } = useEnter<HTMLDivElement>(true);
  const backdrop = useOverlayLayer(ref, { look: styles, ms: 260, onClose });
  const state = isIn ? styles.isIn : "";
  return createPortal(
    <>
      <div ref={backdrop} class={`${styles.backdrop} ${state}`} onMouseDown={onOutside} />
      <div
        ref={ref}
        class={`${styles.dialog} ${state}`}
        style={sizeOf(width)}
        role="dialog"
        aria-modal="true"
        {...{ "aria-label": title, "data-tall": head.isTall }}
      >
        <OverlayHead
          title={title}
          subtitle={head.subtitle}
          icon={head.icon}
          closeLabel={closeLabel}
          isSheet={false}
          onClose={onClose}
        />
        <div class={styles.body}>{children}</div>
        <MoreBelow />
        {foot && <div class={styles.foot}>{foot}</div>}
      </div>
    </>,
    document.body,
  );
};
