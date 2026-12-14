import { isMotionReduced } from "./isMotionReduced";
import { viewTransitionState } from "./viewTransitionState";

// A shared element: `from` in the current state turns into what `to` finds once updated.
export interface Morph {
  from: () => Element | null;
  to: () => Element | null;
}

export interface ViewTransitionOptions {
  // Matched in CSS by :active-view-transition-type(), to style only these transitions.
  types?: string[];
  morph?: Morph;
}

interface Batch {
  updates: (() => void)[];
  types: Set<string>;
  morph: Morph | undefined;
  from: Element | null;
  to: Element | null;
}

// The name the shared element holds, only while its transition runs (one element at a time).
const MORPH = "morph";

let isRunning = false;
// The batch the next update runs: calls made before it runs join it.
let open: Batch | null = null;
let live: { transition: ViewTransition; batch: Batch } | null = null;

const isStill = (): boolean =>
  !document.startViewTransition ||
  !CSS.supports("selector(:active-view-transition-type(a))") ||
  isMotionReduced();

// Nothing running to wait for, and nothing to animate.
const isNow = (): boolean => !isRunning && isStill();

const setName = (element: Element | null, name: string): void => {
  if (element instanceof HTMLElement) element.style.viewTransitionName = name;
};

// Preact renders on a microtask, so a task later the DOM shows the new state (requestAnimationFrame
// does not run while the transition waits for its update).
const rendered = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

const apply = async (batch: Batch): Promise<void> => {
  if (open === batch) open = null;
  viewTransitionState.updating = batch.types;
  try {
    setName(batch.from, "");
    batch.updates.forEach((update) => update());
    await rendered();
  } finally {
    viewTransitionState.updating = null;
  }
  batch.to = batch.morph?.to() ?? null;
  setName(batch.to, MORPH);
};

const run = (batch: Batch): void => {
  isRunning = true;
  const transition = document.startViewTransition({ update: () => apply(batch), types: [...batch.types] });
  live = { transition, batch };
  const done = (): void => {
    setName(batch.to, "");
    isRunning = false;
    live = null;
    if (open) run(open);
  };
  transition.ready.catch(() => undefined);
  transition.finished.then(done, done);
};

const addTypes = (batch: Batch, types: string[]): void => {
  types.forEach((type) => batch.types.add(type));
  if (live?.batch === batch) types.forEach((type) => live?.transition.types.add(type));
};

// Only the first morph of a batch counts: one shared element at a time.
const addMorph = (batch: Batch, morph: Morph | undefined): void => {
  if (batch.morph || !morph) return;
  batch.morph = morph;
  batch.from = morph.from();
  setName(batch.from, MORPH);
};

const openBatch = (): Batch =>
  (open ??= { updates: [], types: new Set(), morph: undefined, from: null, to: null });

// Runs `update` inside a same-document View Transition. A new transition would cut the running one,
// so calls queue up: before the update runs they join it; while it animates they wait for the next.
// With motion off, reduced motion or no support, it just runs the update.
export const viewTransition = (update: () => void, options: ViewTransitionOptions = {}): void => {
  if (isNow()) return update();
  const batch = openBatch();
  batch.updates.push(update);
  addTypes(batch, options.types ?? []);
  addMorph(batch, options.morph);
  if (!isRunning) run(batch);
};
