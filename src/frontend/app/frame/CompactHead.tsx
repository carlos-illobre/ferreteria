import type { JSX, RefObject } from "preact";
import { useEffect, useState } from "preact/hooks";
import { ThemeToggle } from "@lib/ui/index";
import styles from "./CompactHead.module.css";

export interface CompactHeadProps {
  title: string;
  scroller: RefObject<HTMLDivElement | null>;
}

// Once the big title scrolls away, a slim bar with the title fades in (docs/ux/maqueta/kit/kit.css .ph-compact).
export const CompactHead = ({ title, scroller }: CompactHeadProps): JSX.Element => {
  const [isIn, setIsIn] = useState(false);
  useEffect(() => {
    const scroll = scroller.current;
    const onScroll = (): void => {
      const isPast = (scroll?.scrollTop ?? 0) > 44;
      setIsIn(isPast);
      // The sticky tabs go down under it (docs/ux/maqueta/kit/kit.css .ph-scroll.has-compact).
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
