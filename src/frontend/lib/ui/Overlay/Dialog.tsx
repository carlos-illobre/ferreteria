import { createPortal, type JSX } from "preact";
import { useLayer } from "../useLayer/useLayer";
import type { OverlayProps } from "./overlayProps";
import { OverlayHead } from "./OverlayHead";
import { useEnter } from "./useEnter";
import styles from "./Dialog.module.css";

// The desktop form of Overlay: a centered window over a backdrop (docs/ux/maqueta/kit/kit.css .dialog).
export const Dialog = ({
  title = "",
  subtitle,
  icon,
  children,
  foot,
  closeLabel = "Cerrar",
  onClose,
}: OverlayProps): JSX.Element => {
  const { isIn, ref } = useEnter<HTMLDivElement>(true);
  useLayer(onClose);
  const state = isIn ? styles.isIn : "";
  return createPortal(
    <>
      <div class={`${styles.backdrop} ${state}`} onMouseDown={onClose} />
      <div ref={ref} class={`${styles.dialog} ${state}`} role="dialog" aria-modal="true" aria-label={title}>
        <OverlayHead
          title={title}
          subtitle={subtitle}
          icon={icon}
          closeLabel={closeLabel}
          isSheet={false}
          onClose={onClose}
        />
        <div class={styles.body}>{children}</div>
        {foot && <div class={styles.foot}>{foot}</div>}
      </div>
    </>,
    document.body,
  );
};
