// CU-09
// While there is more content below (or above, once scrolled), the scrolling box fades out at that edge
// instead of cutting it.
import { useEffect, useRef } from "preact/hooks";

export interface MoreFadeClasses {
  // More content below.
  below: string;
  // Scrolled down: more content above.
  above: string;
}

const toggle = (el: HTMLElement, classes: MoreFadeClasses): void => {
  el.classList.toggle(classes.below, el.scrollTop + el.clientHeight < el.scrollHeight - 2);
  el.classList.toggle(classes.above, el.scrollTop > 2);
};

export const useMoreFade = <T extends HTMLElement>(classes: MoreFadeClasses): { current: T | null } => {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = (): void => toggle(el, classes);
    const observer = new MutationObserver(update);
    observer.observe(el, { childList: true, subtree: true, attributes: true });
    el.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return ref;
};
