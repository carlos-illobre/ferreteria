// Once the big title scrolls away, a slim bar with the title fades in.
import type { JSX, RefObject } from "preact";
import { useEffect, useState } from "preact/hooks";
import { ThemeToggle } from "@modules/ui-kit/client/ui/index";
import styles from "./CompactHead.module.css";

export interface CompactHeadProps {
  title: string;
  scroller: RefObject<HTMLDivElement | null>;
}

export const CompactHead = ({ title, scroller }: CompactHeadProps): JSX.Element => {
  const [isIn, setIsIn] = useState(false);
  useEffect(() => {
    const scroll = scroller.current;
    const onScroll = (): void => {
      const isPast = (scroll?.scrollTop ?? 0) > 44;
      setIsIn(isPast);
      // The sticky tabs go down under it.
      scroll?.toggleAttribute("data-compact", isPast);
    };
    scroll?.addEventListener("scroll", onScroll, { passive: true });
    return () => scroll?.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div class={`${styles.compact} ${isIn ? styles.isIn : ""}`} inert={!isIn}>
      <span class={styles.title} aria-hidden="true">
        {title}
      </span>
      <span class={styles.theme}>
        <ThemeToggle />
      </span>
    </div>
  );
};
