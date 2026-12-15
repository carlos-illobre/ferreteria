import { createPortal, type ComponentChildren, type JSX } from "preact";
import { OverlayHead } from "../Overlay/OverlayHead";
import { useEnter } from "../Overlay/useEnter";
import { Page } from "../Page/Page";
import { useExit } from "../useExit/useExit";
import { useLayer } from "../useLayer/useLayer";
import { useViewport } from "../useViewport/useViewport";
import styles from "./Drawer.module.css";

export interface DrawerProps {
  title: string;
  subtitle?: string;
  children: ComponentChildren;
  foot?: ComponentChildren;
  // On the phone it is a page: where its «‹» goes back to.
  back: string;
  closeLabel?: string;
  onClose: () => void;
}

const Side = ({
  title,
  subtitle,
  children,
  foot,
  closeLabel = "Cerrar",
  onClose,
}: DrawerProps): JSX.Element => {
  const { isIn, ref } = useEnter<HTMLDivElement>(false);
  useLayer(onClose);
  useExit(ref, { isIn: styles.isIn, isOut: styles.isOut, ms: 260 });
  return createPortal(
    <div ref={ref} class={`${styles.drawer} ${isIn ? styles.isIn : ""}`} role="dialog" aria-label={title}>
      <OverlayHead
        title={title}
        subtitle={subtitle}
        closeLabel={closeLabel}
        isSheet={false}
        onClose={onClose}
      />
      <div class={styles.body}>{children}</div>
      {foot && <div class={styles.foot}>{foot}</div>}
    </div>,
    document.body,
  );
};

// The detail at the side, without covering the list (docs/ux/maqueta/kit/frame.js Mock.drawer);
// on the phone, a page pushed from the side (phone-frame.js). Esc, or its cross, closes it.
export const Drawer = (props: DrawerProps): JSX.Element =>
  useViewport().isPhone.value ? (
    <Page title={props.title} back={props.back} foot={props.foot} onClose={props.onClose}>
      {props.children}
    </Page>
  ) : (
    <Side {...props} />
  );
