// docs/ux/lineamientos.md «Scroll»: how the hint of «more below» looks over a box at rest. It never makes anything worse
// to see or to press: the arrow only goes where nothing is pressed (beside the middle if need be), the fade stops
// under a button seen whole and is shorter in a low box, and with less left than the hint itself there is no arrow and
// the fade is only as tall as what is left (unless a button is cut or out of sight).
export interface HintBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface HintSight {
  width: number;
  height: number;
  // How much of what it holds is still under its bottom edge.
  below: number;
  // What can be pressed or typed in, from the box's top left corner; a row of a list is not one (there are many).
  controls: HintBox[];
}

export interface HintLook {
  // How tall the fade is, and where the middle of the arrow goes across; null: no arrow.
  fade: number;
  arrow: number | null;
}

const FADE = 48;
// What is nearer than this to the edge is not worth telling.
const NEAR = 4;
// In a low box the fade takes this part of it, and there is no room for an arrow.
const FADE_PART = 5;
const LOW = 3 * FADE;
// Without an arrow the fade alone says it: never thinner than this.
const LEAST_FADE = 12;
// The arrow with its space under it and the air it keeps from what is pressed.
const ARROW_BAND = 38;
const ARROW_HALF = 18;

const arrowAt = ({ width, height, controls }: HintSight): number | null => {
  if (height < LOW) return null;
  const taken = controls.filter((one) => one.bottom > height - ARROW_BAND && one.top < height);
  const isFree = (x: number): boolean =>
    x >= ARROW_HALF &&
    x <= width - ARROW_HALF &&
    taken.every((one) => x + ARROW_HALF <= one.left || x - ARROW_HALF >= one.right);
  const middle = width / 2;
  const places = [middle, ...taken.flatMap((one) => [one.left - ARROW_HALF, one.right + ARROW_HALF])];
  const free = places.filter(isFree).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
  return free[0] ?? null;
};

const fadeOf = ({ height, below, controls }: HintSight, tall: number): number => {
  const whole = controls.filter((one) => one.top >= 0 && one.bottom <= height);
  const room = height - Math.max(0, ...whole.map((one) => one.bottom));
  return Math.min(tall, below, room);
};

const isButtonMissed = ({ height, controls }: HintSight): boolean =>
  controls.some((one) => one.bottom > height + NEAR);

// Its fade alone, as tall as what is left, if it covers nothing.
const littleLook = (fade: number): HintLook | null => (fade < NEAR ? null : { fade, arrow: null });

const fullLook = (fade: number, arrow: number | null): HintLook => ({
  fade: arrow === null ? Math.max(fade, LEAST_FADE) : fade,
  arrow,
});

export const hintFor = (sight: HintSight): HintLook | null => {
  if (!sight.height || sight.below < NEAR) return null;
  const tall = Math.min(FADE, sight.height / FADE_PART);
  const fade = fadeOf(sight, tall);
  const isLittle = sight.below < tall && !isButtonMissed(sight);
  return isLittle ? littleLook(fade) : fullLook(fade, arrowAt(sight));
};
