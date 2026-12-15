import { createPortal, type ComponentChildren, type JSX } from "preact";
import { useLayoutEffect } from "preact/hooks";
import { Icon } from "../Icon/Icon";
import { FootStack } from "../Overlay/FootStack";
import { useEnter } from "../Overlay/useEnter";
import { useExit } from "../useExit/useExit";
import { useLayer } from "../useLayer/useLayer";
import { ThemeToggle } from "../ThemeToggle/ThemeToggle";
import styles from "./Page.module.css";

export interface PageProps {
  title: string;
  // Where «‹» goes back to («Productos»).
  back: string;
  children: ComponentChildren;
  foot?: ComponentChildren;
  // The foot's buttons one under the other, full width (catalog ProductPage, AnomalyPage, ReportPage).
  isFootStacked?: boolean | undefined;
  // The body's children come in one after the other (fb.css .fb-anim), in a column with gap s3.
  isStaggered?: boolean | undefined;
  onClose: () => void;
}

// While a page is open the screen under it slides a little to the left (kit.css .ph-app.is-behind).
const useBehind = (): void =>
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset["pageOpen"] = "";
    return () => {
      delete root.dataset["pageOpen"];
    };
  }, []);

const Body = ({ isStaggered, children }: Pick<PageProps, "isStaggered" | "children">): JSX.Element => (
  <div class={styles.body}>{isStaggered ? <div class={styles.stagger}>{children}</div> : children}</div>
);

const Foot = ({ isFootStacked, foot }: Pick<PageProps, "isFootStacked" | "foot">): JSX.Element => (
  <div class={styles.foot}>{isFootStacked ? <FootStack>{foot}</FootStack> : foot}</div>
);

// A phone screen pushed from the side over the current one, with «‹ Back» on top
// (docs/ux/maqueta/kit/phone-frame.js Mock.page). Esc, or «‹», closes it.
export const Page = ({
  title,
  back,
  children,
  foot,
  isFootStacked,
  isStaggered,
  onClose,
}: PageProps): JSX.Element => {
  const { isIn, ref } = useEnter<HTMLElement>(false);
  useLayer(onClose);
  useExit(ref, { isIn: styles.isIn, isOut: styles.isOut, ms: 280 });
  useBehind();
  return createPortal(
    <section
      ref={ref}
      class={`${styles.page} ${isIn ? styles.isIn : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div class={styles.head}>
        <div class={styles.side}>
          <button type="button" class={styles.back} onClick={onClose}>
            <Icon name="chevron-left" size="l" />
            <span>{back}</span>
          </button>
        </div>
        <div class={styles.title}>{title}</div>
        <div class={`${styles.side} ${styles.right}`}>
          <ThemeToggle />
        </div>
      </div>
      <Body isStaggered={isStaggered}>{children}</Body>
      {foot && <Foot isFootStacked={isFootStacked} foot={foot} />}
    </section>,
    document.body,
  );
};
