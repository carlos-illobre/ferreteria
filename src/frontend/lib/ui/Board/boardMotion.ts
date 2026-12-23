// The board's curves and its small effects.
import { isMotionReduced } from "@modules/ui-kit/client/motion/isMotionReduced";

// The board's curves and its small effects.
export const BOARD_EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const SPRING = "cubic-bezier(0.34, 1.4, 0.64, 1)";

const token = (name: string): string =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// A number that changed jumps and takes the action colour for a moment.
export const bump = (el: Element | null | undefined): void => {
  if (!el || isMotionReduced()) return;
  const lit = { transform: "scale(1.4)", background: token("--action"), color: token("--on-action") };
  el.animate([{ transform: "scale(1)" }, { ...lit, offset: 0.35 }, { transform: "scale(1)" }], {
    duration: 560,
    easing: SPRING,
  });
};

// A card that appears (added by the screen) pops in.
export const pop = (el: Element): void => {
  if (isMotionReduced()) return;
  el.animate(
    [
      { opacity: 0, transform: "translateY(-10px) scale(0.92)" },
      { opacity: 1, transform: "none" },
    ],
    { duration: 460, easing: SPRING, fill: "backwards" },
  );
};

// A card that landed in its column glows once.
export const glow = (el: Element): void => {
  if (isMotionReduced()) return;
  const brand = token("--brand");
  el.animate([{ boxShadow: `0 0 0 0 ${brand}` }, { boxShadow: "0 0 0 10px transparent" }], {
    duration: 600,
    easing: "cubic-bezier(0.4, 0, 1, 1)",
  });
};

// A card that stays in its column slides from where it was (FLIP).
export const shift = (el: Element, from: DOMRect): void => {
  const to = el.getBoundingClientRect();
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  if (Math.abs(dx) + Math.abs(dy) <= 0.5 || isMotionReduced()) return;
  el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
    duration: 340,
    easing: BOARD_EASE,
  });
};

// Stop whatever a floating card was doing, so a new animation starts from where it is seen.
export const park = (el: Element): void => el.getAnimations().forEach((each) => each.cancel());
