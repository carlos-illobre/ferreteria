// While a gate is up, nothing of the page but the gate on top can be reached (focus, clicks, screen readers): neither
// what was there nor what is added meanwhile (a window that was about to open). Once it goes, each thing is as it was.
type Own = readonly (Element | null)[];

// The gates up, newest last, and what they made inert (what already was stays the page's own affair).
const gates: Own[] = [];
const held = new Set<HTMLElement>();

const hold = (each: HTMLElement): void => {
  if (each.inert) return;
  each.inert = true;
  held.add(each);
};
const free = (each: HTMLElement): void => {
  if (held.delete(each)) each.inert = false;
};

const update = (): void => {
  const top = gates.at(-1);
  for (const each of document.body.children) {
    if (!(each instanceof HTMLElement)) continue;
    if (!top || top.includes(each)) free(each);
    else hold(each);
  }
};

let watching: MutationObserver | null = null;
const watch = (): void => {
  watching ??= new MutationObserver(update);
  watching.observe(document.body, { childList: true });
};

// Returns what lets it go.
export const inertBelow = (own: Own): (() => void) => {
  gates.push(own);
  update();
  watch();
  return () => {
    gates.splice(gates.indexOf(own), 1);
    update();
    if (gates.length > 0) return;
    watching?.disconnect();
    held.clear();
  };
};
