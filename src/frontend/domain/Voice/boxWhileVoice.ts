// RF-VE-19: what the keys do in the box that is being spoken to.
// An Enter meant to end it, that comes as the results do, would add the first one to the sale (RF-TE-13).
const LATE_MS = 600;

const isEnterIn = (event: KeyboardEvent, box: Element): boolean =>
  event.key === "Enter" && event.target === box;

const swallow = (event: Event): void => {
  event.preventDefault();
  event.stopImmediatePropagation();
};

// Writing in it drops what was being said, and goes on from what it shows; Enter ends it; Esc drops it, wherever the cursor is.
// Returns how to stop watching.
export const watchBox = (
  box: Element,
  { finish, drop }: Record<"finish" | "drop", () => void>,
): (() => void) => {
  const watching = new AbortController();
  const { signal } = watching;
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") drop();
    if (!isEnterIn(event, box)) return;
    swallow(event);
    finish();
  };
  // After the finder took what was written: dropping first would put back what the box had.
  document.addEventListener("input", ({ target }) => target === box && drop(), { signal });
  document.addEventListener("keydown", onKey, { signal, capture: true });
  return () => watching.abort();
};

// What was said last, in sight, once the box has it.
export const showEnd = (box: HTMLElement): void =>
  void requestAnimationFrame(() => (box.scrollLeft = box.scrollWidth));

// On the computer, once it has searched: the cursor goes to the box, to correct it or to go on with the arrows, unless it is already
// somewhere else.
export const enterSpoken = (box: HTMLElement): void => {
  const cursor = document.activeElement;
  if (cursor === document.body || box.closest("[data-field]")?.contains(cursor)) box.focus();
  const onKey = (event: KeyboardEvent): void => void (isEnterIn(event, box) && swallow(event));
  document.addEventListener("keydown", onKey, true);
  setTimeout(() => document.removeEventListener("keydown", onKey, true), LATE_MS);
};
