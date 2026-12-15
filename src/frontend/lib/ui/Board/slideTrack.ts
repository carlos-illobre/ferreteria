import { placeInk, transitionOf } from "./placeInk";

export interface PhoneParts {
  view: HTMLElement | null;
  track: HTMLElement | null;
  strip: HTMLElement | null;
}

// The board's height eases to fit the column shown (docs/ux/maqueta/fb.js fit).
export const fitHeight = (parts: PhoneParts, index: number): void => {
  const column = parts.track?.children[index] as HTMLElement | undefined;
  if (parts.view && column) parts.view.style.height = `${column.offsetHeight}px`;
};

// Shows column `index`: the track slides, the pill follows, the height fits.
export const slideTrack = (parts: PhoneParts, index: number, isInstant: boolean): void => {
  if (!parts.track) return;
  const transition = transitionOf(isInstant, "transform var(--time-nav) var(--ease)");
  Object.assign(parts.track.style, { transition, transform: `translateX(${-100 * index}%)` });
  placeInk(parts.strip, index, isInstant);
  fitHeight(parts, index);
};

export interface TrackDrag {
  index: number;
  count: number;
  dx: number;
}

// Past the first and the last column the track resists.
const resisted = ({ index, count, dx }: TrackDrag): number => {
  const isEdge = (index === 0 && dx > 0) || (index === count - 1 && dx < 0);
  return isEdge ? dx / 3 : dx;
};

// While the finger drags the track sideways, the pill's selection follows it.
export const dragTrack = (parts: PhoneParts, at: TrackDrag): void => {
  const dx = resisted(at);
  if (!parts.track || !parts.view) return;
  Object.assign(parts.track.style, {
    transition: "none",
    transform: `translateX(calc(${-100 * at.index}% + ${dx}px))`,
  });
  const p = at.index - dx / Math.max(1, parts.view.clientWidth);
  placeInk(parts.strip, Math.max(0, Math.min(at.count - 1, p)), true);
};
