// How much of a box a tap on its arrow goes down: what was at the bottom is still in sight, and, if more is left, it
// stops where the arrow has a place again, for the next tap.
import { hintFor, type HintSight } from "./hintFor";

const [MOST, LEAST] = [0.8, 0.5];
const TRY = 4;

const after = (sight: HintSight, step: number): HintSight => ({
  ...sight,
  below: sight.below - step,
  controls: sight.controls.map((one) => ({ ...one, top: one.top - step, bottom: one.bottom - step })),
});

// The browser stops within a pixel of what it is asked.
const hasPlace = (sight: HintSight, step: number): boolean =>
  [step - 1, step + 1].every((one) => hintFor(after(sight, one))?.arrow !== null);

export const stepFor = (sight: HintSight): number => {
  const most = Math.round(sight.height * MOST);
  for (let step = most; step >= sight.height * LEAST; step -= TRY) if (hasPlace(sight, step)) return step;
  return most;
};
