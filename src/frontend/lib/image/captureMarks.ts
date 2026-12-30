// RF-EM-01 ADR-0038: what the capture of the screen changes from what the page shows. A busy state painted
// while the screen is drawn must not end up in the capture: data-capture="skip" is left out, and
// data-capture="restore" (kept transparent meanwhile) is drawn as it was before.
const markOf = (node: Node): string | undefined => (node as Partial<HTMLElement>).dataset?.["capture"];

// A live camera has no file to draw again: the library would wait for it forever. Its box stays, dark.
export const isLeftOut = (node: Node): boolean => markOf(node) === "skip" || node.nodeName === "VIDEO";

export const restoreInClone = (cloned: Node): void => {
  if (markOf(cloned) === "restore") (cloned as HTMLElement).style.opacity = "1";
};
