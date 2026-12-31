// RF-VE-17: the words of the names of some people, read once to look for them in many texts (namesSomeone).
import { readLikeness } from "@shared/likeness/readLikeness";

export const wordsOfNames = (names: readonly string[]): ReadonlySet<string> =>
  new Set(names.flatMap((name) => readLikeness(name).words.map(({ word }) => word)));
