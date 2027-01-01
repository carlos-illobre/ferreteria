// The phone form of Overlay: a sheet that rises from the bottom.
import { createPortal, type JSX, type RefObject } from "preact";
import type { OverlayFormProps } from "./overlayProps";
import { OverlayHead } from "./OverlayHead";
import { useEnter } from "./useEnter";
import { useOverlayLayer } from "./useOverlayLayer";
import { MoreBelow } from "../MoreBelow/MoreBelow";
import styles from "./Sheet.module.css";

const useSheet = (
  onClose: () => void,
): {
  state: string | undefined;
  ref: RefObject<HTMLElement | null>;
  backdrop: RefObject<HTMLDivElement | null>;
} => {
  const { isIn, ref } = useEnter<HTMLElement>(false);
  const backdrop = useOverlayLayer(ref, { look: styles, ms: 280, onClose });
  return { state: isIn ? styles.isIn : "", ref, backdrop };
};

export const Sheet = ({
  title,
  children,
  foot,
  closeLabel = "Cerrar",
  onClose,
  onOutside,
  ...head
}: OverlayFormProps): JSX.Element => {
  const { state, ref, backdrop } = useSheet(onClose);
  return createPortal(
    <>
      <div ref={backdrop} class={`${styles.backdrop} ${state}`} onClick={onOutside} />
      <section
        ref={ref}
        class={`${styles.sheet} ${state}`}
        role="dialog"
        aria-modal="true"
        {...{ "aria-label": title, "data-tall": head.isTall }}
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
