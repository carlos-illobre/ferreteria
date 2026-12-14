import { useEffect, useRef } from "preact/hooks";

const toggle = (el: HTMLElement, className: string): void => {
  el.classList.toggle(className, el.scrollTop + el.clientHeight < el.scrollHeight - 2);
};

// While there is more content below, the scrolling box fades out at the bottom instead of cutting it.
export const useMoreFade = <T extends HTMLElement>(className: string): { current: T | null } => {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = (): void => toggle(el, className);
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
