// The phone form of Overlay: a sheet that rises from the bottom.
import { createPortal, type JSX } from "preact";
import type { OverlayProps } from "./overlayProps";
import { OverlayHead } from "./OverlayHead";
import { useEnter } from "./useEnter";
import { useOverlayLayer } from "./useOverlayLayer";
import { MoreBelow } from "../MoreBelow/MoreBelow";
import styles from "./Sheet.module.css";

export const Sheet = ({
  title,
  children,
  foot,
  closeLabel = "Cerrar",
  onClose,
  ...head
}: OverlayProps): JSX.Element => {
  const { isIn, ref } = useEnter<HTMLElement>(false);
  const backdrop = useOverlayLayer(ref, { look: styles, ms: 280, onClose });
  const state = isIn ? styles.isIn : "";
  return createPortal(
    <>
      <div ref={backdrop} class={`${styles.backdrop} ${state}`} onClick={onClose} />
      <section
        ref={ref}
        class={`${styles.sheet} ${state}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div class={styles.grabber} aria-hidden="true" data-sheet />
        {title !== undefined && (
          <OverlayHead
            title={title}
            subtitle={head.subtitle}
            icon={head.icon}
            closeLabel={closeLabel}
            isSheet
            onClose={onClose}
          />
        )}
        <div class={styles.body}>{children}</div>
        <MoreBelow />
        {foot && <div class={styles.foot}>{foot}</div>}
      </section>
    </>,
    document.body,
  );
};
