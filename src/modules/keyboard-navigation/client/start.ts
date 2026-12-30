// RF-TE-41: where the mark starts by itself ([data-mark-start]): in a window that opens, or in what comes on the page, as the
// profit of a product that has none. Of a group, on the option chosen or the first.
import { openLayer } from "./layers";
import { home } from "./marks";

export const startIn = (root: Element): HTMLElement | null => {
  const start = root.matches("[data-mark-start]") ? root : root.querySelector("[data-mark-start]");
  return (home([...(start?.querySelectorAll("[role=radio]") ?? [])]) ?? start) as HTMLElement | null;
};

export const startAmong = (changes: MutationRecord[]): HTMLElement | null => {
  if (openLayer()) return null;
  const came = changes.flatMap(({ addedNodes }) => [...addedNodes]).filter((node) => node instanceof Element);
  return came.map(startIn).find(Boolean) ?? null;
};
