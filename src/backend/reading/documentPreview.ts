// ADR-0034 §9: what is told of a document while it is read: each element of its list once it is whole and valid, in order, as the
// caller shows it (linked to the catalog). Only a preview: one that cannot be shown is left out, since the final answer goes
// through the same and is the one that fails.
import * as v from "valibot";
import type { DocumentKind, ToldStage } from "@shared/reading/types";
import { readingLimits } from "@shared/reading/readingLimits";
import { documentLists, type ElementOf } from "./documentLists";
import { documentSchemas, type DocumentOf } from "./documentSchemas";
import { listReader } from "./listReader";

// What the document says before its list, of what came so far.
export type HeadOf<K extends DocumentKind> = Partial<Omit<DocumentOf<K>, "lines">>;

export interface LiveReading<K extends DocumentKind> {
  tell: (stage: ToldStage<unknown>) => void;
  // Without it, the element goes as it was read.
  shown?: ((element: ElementOf<K>, head: HeadOf<K>) => Promise<unknown> | unknown) | undefined;
}

export interface DocumentPreview {
  onText: (piece: string) => void;
  // How many elements were told, once the ones on their way are; without a list, whether it began.
  told: () => Promise<number>;
}

// Many times what a line of a paper takes, with every letter escaped.
const mostLetters = 20_000;

// Each field whole and valid, as the answer will have it.
const headReader = <K extends DocumentKind>(kind: K) => {
  const head: Record<string, unknown> = {};
  const fields: Record<string, v.GenericSchema> = documentSchemas[kind].entries;
  const onField = (name: string, value: unknown): void => {
    const schema = Object.hasOwn(fields, name) && fields[name];
    const read = schema && v.safeParse(schema, value);
    if (read && read.success) head[name] = read.output;
  };
  return { head: head as HeadOf<K>, onField };
};

// Without lines it only tells that it began.
const beginning = ({ tell }: Pick<LiveReading<DocumentKind>, "tell">): DocumentPreview => {
  let count = 0;
  const onText = (piece: string): void => {
    if (!piece || count > 0) return;
    tell({ stage: "writing" });
    count = 1;
  };
  return { onText, told: async () => count };
};

export const documentPreview = <K extends DocumentKind>(
  kind: K,
  live: LiveReading<K> | undefined,
): DocumentPreview => {
  const list = documentLists[kind];
  if (!live) return { onText: () => undefined, told: async () => 0 };
  if (!list) return beginning(live);
  const { tell, shown = (element) => element } = live;
  const { head, onField } = headReader(kind);
  let count = 0;
  let turn = Promise.resolve();
  const show = async (element: ElementOf<K>): Promise<void> => {
    const ready = await shown(element, head);
    count += 1;
    tell({ stage: "element", element: ready, count });
  };
  const onElement = (element: unknown): void => {
    const read = v.safeParse(list.element, element);
    if (!read.success) return;
    turn = turn.then(() => show(read.output as ElementOf<K>)).catch(() => undefined);
  };
  return {
    onText: listReader({ key: list.key, mostElements: readingLimits.lines, mostLetters, onElement, onField }),
    told: () => turn.then(() => count),
  };
};
