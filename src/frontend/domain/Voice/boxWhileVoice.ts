// RF-VE-21: what the keys do in the box that is being spoken to.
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
};

// Once it ended by itself. What is written in the box meanwhile, or read by a barcode reader, is meant, and its Enter too.
export const guardEnter = (box: HTMLElement): void => {
  const guarding = new AbortController();
  const options = { signal: guarding.signal, capture: true };
  const stop = (): void => guarding.abort();
  document.addEventListener("keydown", (event) => isEnterIn(event, box) && swallow(event), options);
  box.addEventListener("input", stop, options);
  setTimeout(stop, LATE_MS);
};

const isCharacter = ({ key, altKey, ctrlKey, metaKey }: KeyboardEvent): boolean =>
  key.length === 1 && key !== " " && !(altKey || ctrlKey || metaKey);

// RF-TE-14: written with the cursor on the microphone, by somebody or by a barcode reader, nothing is lost: it stops listening, and this
// key and the next ones go to the box, in place of what it had.
export const toBoxFrom = (event: KeyboardEvent, box: HTMLInputElement, drop: () => void): void => {
  if (!isCharacter(event)) return;
  drop();
  box.focus();
  // Once the box has again what it had, and before the key writes.
  queueMicrotask(() => box.select());
};
