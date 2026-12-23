// RF-PN-17, ADR-0014: the canvas's animations, with the Web Animations API (no style attributes, so the CSP stays):
// an element added after the diagram opened grows in; one that changes place without being dragged (undo, redo, the
// keys) glides from where it was; a line that is drawn again traces itself; the drawing glides when the host zooms
// or fits. All off when the host turns motion off or the system asks for reduced motion.
import type { Bounds, Point } from "../shared/types";
import type { Viewport } from "./viewport";

export interface Animatable {
  animate: (keyframes: Keyframe[], options: KeyframeAnimationOptions) => unknown;
}

const bounce = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const smooth = "cubic-bezier(0.2, 0.8, 0.2, 1)";

const isOn = (setting: boolean, reduced: { matches: boolean } | undefined): boolean =>
  setting && !reduced?.matches;

const appear = (element: Animatable): void => {
  element.animate(
    [
      { opacity: 0, transform: "scale(0.6)" },
      { opacity: 1, transform: "none" },
    ],
    { duration: 340, easing: bounce },
  );
};

// How far a box moved: null when it did not.
const shiftOf = (before: Bounds, after: Bounds): Point | null => {
  const by = { x: before.x - after.x, y: before.y - after.y };
  return by.x || by.y ? by : null;
};

const glide = (element: Animatable, from: Point): void => {
  element.animate([{ transform: `translate(${from.x}px, ${from.y}px)` }, { transform: "none" }], {
    duration: 260,
    easing: smooth,
  });
};

const trace = (element: Animatable, length: number): void => {
  const dash = `${length} ${length}`;
  element.animate(
    [
      { strokeDasharray: dash, strokeDashoffset: length },
      { strokeDasharray: dash, strokeDashoffset: 0 },
    ],
    { duration: 300, easing: smooth },
  );
};

const transformOf = ({ x, y, scale }: Viewport): string => `translate(${x}px, ${y}px) scale(${scale})`;

const viewGlide = (element: Animatable, from: Viewport, to: Viewport): void => {
  element.animate([{ transform: transformOf(from) }, { transform: transformOf(to) }], {
    duration: 280,
    easing: smooth,
  });
};

// known: the ids the drawing had at its last draw, so a shape that comes back into the screen (visiblePart) is not
// taken for one just added.
export interface MotionNow {
  isOn: boolean;
  isOpen: boolean;
  isDragging: boolean;
  known: Set<string>;
}

const isFree = (now: MotionNow): boolean => now.isOn && !now.isDragging;

interface Placed {
  id: string;
  before: Bounds | null;
  after: Bounds;
}

// Whether something just drawn was added since the last draw (not back into the screen) after the diagram opened.
const isAdded = (id: string, now: MotionNow): boolean => now.isOpen && !now.known.has(id);

// A shape drawn at after, that was at before (null: just drawn): it glides, grows in if it is new, or stays still.
const placed = (element: Animatable, { id, before, after }: Placed, now: MotionNow): void => {
  if (!isFree(now)) return;
  if (!before) {
    if (isAdded(id, now)) appear(element);
    return;
  }
  const by = shiftOf(before, after);
  if (by) glide(element, by);
};

type Path = Animatable & { getTotalLength: () => number };

// A line drawn anew traces itself: when its points change, or when it is added; not while dragging nor at opening.
const redrawn = (
  path: Path | null | undefined,
  line: { id: string; isFirst: boolean },
  now: MotionNow,
): void => {
  const isFresh = line.isFirst ? isAdded(line.id, now) : now.isOpen;
  if (path && isFree(now) && isFresh) trace(path, path.getTotalLength());
};

export const canvasMotion = { isOn, appear, shiftOf, glide, trace, viewGlide, placed, redrawn };
