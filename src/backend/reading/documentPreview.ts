// ADR-0034 §9: what is told of a document while it is read: each element of its list once it is whole and valid, in order, as the
// caller shows it (linked to the catalog). Only a preview: one that cannot be shown is left out, since the final answer goes
// through the same and is the one that fails.
import * as v from "valibot";
import type { DocumentKind, ToldStage } from "@shared/reading/types";
import { readingLimits } from "@shared/reading/readingLimits";
import { documentLists, type ElementOf } from "./documentLists";
import { listReader } from "./listReader";

export interface LiveReading<K extends DocumentKind> {
  tell: (stage: ToldStage<unknown>) => void;
  // Without it, the element goes as it was read.
  shown?: ((element: ElementOf<K>) => Promise<unknown> | unknown) | undefined;
}

export interface DocumentPreview {
  onText: (piece: string) => void;
  // How many elements were told, once the ones on their way are.
  told: () => Promise<number>;
}

// Many times what a line of a paper takes, with every letter escaped.
const mostLetters = 20_000;

export const documentPreview = <K extends DocumentKind>(
  kind: K,
  live: LiveReading<K> | undefined,
): DocumentPreview => {
  const list = documentLists[kind];
  if (!live || !list) return { onText: () => undefined, told: async () => 0 };
  const { tell, shown = (element) => element } = live;
  let count = 0;
  let turn = Promise.resolve();
  const show = async (element: ElementOf<K>): Promise<void> => {
    const ready = await shown(element);
    count += 1;
    tell({ stage: "element", element: ready, count });
  };
  const onElement = (element: unknown): void => {
    const read = v.safeParse(list.element, element);
    if (!read.success) return;
    turn = turn.then(() => show(read.output as ElementOf<K>)).catch(() => undefined);
  };
  return {
    onText: listReader({ key: list.key, mostElements: readingLimits.lines, mostLetters, onElement }),
    told: () => turn.then(() => count),
  };
};
