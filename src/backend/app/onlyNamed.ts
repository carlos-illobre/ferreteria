// ADR-0034 §4: the one of ours (a supplier, a customer) that a name read from a photo names: without case nor accents, by whole
// words, one name inside the other («Don Tito» is «Electricidad Don Tito»). With the same name, that one; with several
// («Juan» and two customers called so), none: the person picks it, and nobody is charged for another.
import { foldSearchText } from "@shared/catalog/foldSearchText";

const wordsOf = (name: string): string[] =>
  foldSearchText(name)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

const isInside = (some: string[], all: string[]): boolean =>
  some.length > 0 && some.every((word) => all.includes(word));

export const onlyNamed = <T extends { name: string }>(read: string | null, ours: T[]): T | null => {
  const words = wordsOf(read ?? "");
  const same = ours.filter(({ name }) => wordsOf(name).join(" ") === words.join(" "));
  const near = ours.filter(({ name }) => isInside(words, wordsOf(name)) || isInside(wordsOf(name), words));
  const [only, another] = same.length ? same : near;
  return only && !another ? only : null;
};
