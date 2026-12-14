// Animations are off by the user's choice (html[data-motion="off"]) or by the system preference.
export const isMotionReduced = (): boolean =>
  document.documentElement.dataset["motion"] === "off" ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;
