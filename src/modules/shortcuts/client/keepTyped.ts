// RF-TE-23: a click takes the cursor out of the box, and the browser then tells the box that its value changed. A
// shortcut leaves the cursor where it is, so it tells the box itself, before doing anything.
export const watchTyped = (signal: AbortSignal): (() => void) => {
  let typed: EventTarget | null = null;
  const options = { signal, capture: true };
  addEventListener("input", ({ target }) => void (typed = target), options);
  addEventListener("change", () => void (typed = null), options);
  return () => {
    typed?.dispatchEvent(new Event("change", { bubbles: true }));
    typed = null;
  };
};
