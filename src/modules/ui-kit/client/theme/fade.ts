// A new View Transition cuts the running one (and rejects its promises), so changes queue up:
// while a fade runs, the next updates wait and go together in the following fade.
let isRunning = false;
const queue: (() => void)[] = [];

const isStill = (): boolean =>
  !document.startViewTransition ||
  document.documentElement.dataset["motion"] === "off" ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const next = (): void => {
  isRunning = false;
  const pending = queue.splice(0);
  if (pending.length) fade(() => pending.forEach((update) => update()));
};

export const fade = (update: () => void): void => {
  if (isRunning) {
    queue.push(update);
    return;
  }
  if (isStill()) {
    update();
    return;
  }
  isRunning = true;
  const transition = document.startViewTransition(update);
  transition.ready.catch(() => undefined);
  transition.finished.then(next, next);
};
