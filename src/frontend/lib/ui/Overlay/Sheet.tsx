import { createPortal, type JSX } from "preact";
import type { OverlayProps } from "./overlayProps";
import { OverlayHead } from "./OverlayHead";
import { useEnter } from "./useEnter";
import { useOverlayLayer } from "./useOverlayLayer";
import styles from "./Sheet.module.css";

// The phone form of Overlay: a sheet that rises from the bottom (docs/ux/maqueta/kit/kit.css .sheet).
export const Sheet = ({
  title,
  subtitle,
  icon,
  children,
  foot,
  closeLabel = "Cerrar",
  onClose,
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
        <div class={styles.grabber} aria-hidden="true" />
        {title !== undefined && (
          <OverlayHead
            title={title}
            subtitle={subtitle}
            icon={icon}
            closeLabel={closeLabel}
            isSheet
            onClose={onClose}
          />
        )}
        <div class={styles.body}>{children}</div>
        {foot && <div class={styles.foot}>{foot}</div>}
      </section>
    </>,
    document.body,
  );
};
