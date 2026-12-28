// RF-TE-05: where the frame of the mark goes, and how much of it shows inside what scrolls or cuts what is marked.
interface Edges {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const cut = (a: Edges, b: Edges): Edges => ({
  left: Math.max(a.left, b.left),
  top: Math.max(a.top, b.top),
  right: Math.min(a.right, b.right),
  bottom: Math.min(a.bottom, b.bottom),
});

const grow = ({ left, top, right, bottom }: Edges, by: number): Edges => ({
  left: left - by,
  top: top - by,
  right: right + by,
  bottom: bottom + by,
});

const cutsInside = (element: Element): boolean => {
  const { overflowX, overflowY } = getComputedStyle(element);
  return `${overflowX}${overflowY}`.replaceAll("visible", "") !== "";
};

// The frame goes out of what is marked by its gap: at the edge of what scrolls it, that much shows too.
const shownPart = (element: Element, frame: Edges, gap: number): Edges => {
  let shown = frame;
  for (let up = element.parentElement; up && up !== document.body; up = up.parentElement)
    if (cutsInside(up)) shown = cut(shown, grow(up.getBoundingClientRect(), Math.max(gap, 0)));
  return shown;
};

const gapOf = (element: Element): number =>
  parseFloat(getComputedStyle(element).getPropertyValue("--mark-gap")) || 0;

const px = (value: number): string => `${value}px`;

export const placeBox = (box: HTMLElement, element: Element): void => {
  const gap = gapOf(element);
  const frame = grow(element.getBoundingClientRect(), gap);
  const shown = shownPart(element, frame, gap);
  const hidden = [
    shown.top - frame.top,
    frame.right - shown.right,
    frame.bottom - shown.bottom,
    shown.left - frame.left,
  ];
  Object.assign(box.style, {
    left: px(frame.left),
    top: px(frame.top),
    width: px(frame.right - frame.left),
    height: px(frame.bottom - frame.top),
    clipPath: `inset(${hidden.map(px).join(" ")})`,
  });
  box.dataset["markBox"] = element.closest("[data-tabs]") ? "top" : "";
};
