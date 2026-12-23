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

export interface MotionNow {
  isOn: boolean;
  isOpen: boolean;
  isDragging: boolean;
}

const isFree = (now: MotionNow): boolean => now.isOn && !now.isDragging;

// A shape drawn at after, that was at before (null: just added): it glides, grows in, or stays still.
const placed = (
  element: Animatable,
  move: { before: Bounds | null; after: Bounds },
  now: MotionNow,
): void => {
  if (!isFree(now)) return;
  if (!move.before) {
    if (now.isOpen) appear(element);
    return;
  }
  const by = shiftOf(move.before, move.after);
  if (by) glide(element, by);
};

type Path = Animatable & { getTotalLength: () => number };

// A line drawn anew: it traces itself, but while dragging and when the diagram opens.
const redrawn = (path: Path | null | undefined, now: MotionNow): void => {
  if (path && isFree(now) && now.isOpen) trace(path, path.getTotalLength());
};

export const canvasMotion = { isOn, appear, shiftOf, glide, trace, viewGlide, placed, redrawn };
