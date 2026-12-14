import type { JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import styles from "./ActionBar.module.css";

// Where a phone screen puts its main action, fixed above the bottom bar (docs/ux/maqueta/kit/kit.css
// .ph-actionbar). Empty, it takes no room. Its height lifts the toasts above it.
export const ActionBarSlot = (): JSX.Element => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = document.documentElement.style;
    const observer = new ResizeObserver(([entry]) =>
      root.setProperty("--action-bar-h", `${entry?.borderBoxSize[0]?.blockSize ?? 0}px`),
    );
    if (ref.current) observer.observe(ref.current);
    return () => {
      observer.disconnect();
      root.removeProperty("--action-bar-h");
    };
  }, []);
  return <div ref={ref} class={styles.bar} data-action-bar />;
};
