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

const oneOf = <T>([only, ...others]: T[]): T | null => (only && !others.length ? only : null);

interface Named {
  // Also when ours is the shorter («ERPA S.R.L.» is our «ERPA»). Not for a customer: «Juan Pérez», who is not on the
  // list, is not our «Juan».
  isPartOfRead: boolean;
}

export const onlyNamed = <T extends { name: string }>(
  read: string | null,
  ours: T[],
  named: Named = { isPartOfRead: false },
): T | null => {
  const words = wordsOf(read ?? "");
  if (!words.length) return null;
  const same = ours.filter(({ name }) => wordsOf(name).join(" ") === words.join(" "));
  const isNear = (name: string[]): boolean =>
    isInside(words, name) || (named.isPartOfRead && isInside(name, words));
  return oneOf(same.length ? same : ours.filter(({ name }) => isNear(wordsOf(name))));
};
