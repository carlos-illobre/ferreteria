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

const cutsInside = (element: Element): boolean => {
  const { overflowX, overflowY } = getComputedStyle(element);
  return `${overflowX}${overflowY}`.replaceAll("visible", "") !== "";
};

const shownPart = (element: Element, frame: Edges): Edges => {
  let shown = frame;
  for (let up = element.parentElement; up && up !== document.body; up = up.parentElement)
    if (cutsInside(up)) shown = cut(shown, up.getBoundingClientRect());
  return shown;
};

const frameOf = (element: Element): Edges => {
  const gap = parseFloat(getComputedStyle(element).getPropertyValue("--mark-gap")) || 0;
  const { left, top, right, bottom } = element.getBoundingClientRect();
  return { left: left - gap, top: top - gap, right: right + gap, bottom: bottom + gap };
};

const px = (value: number): string => `${value}px`;

export const placeBox = (box: HTMLElement, element: Element): void => {
  const frame = frameOf(element);
  const shown = shownPart(element, frame);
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
