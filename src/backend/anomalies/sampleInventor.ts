// ADR-0025 §3, Constitución 11.1: the invented values of one sample. The same original always gets the same value
// («Juan Pérez» is «Persona 1» wherever it appears, «JUAN PÉREZ» is «PERSONA 1»), so the structure stays readable.
import { sampleDigits } from "./sampleDigits";

export type InventedKind = "Persona" | "Proveedor" | "Rubro" | "Nota" | "Texto" | "Calle";

export interface SampleInventor {
  digits: (run: string) => string;
  email: (address: string) => string;
  named: (kind: InventedKind, original: string) => string;
}

// Upper or lower case as the original; anything else, as invented.
const cased = (original: string, invented: string): string => {
  if (original === original.toUpperCase() && original !== original.toLowerCase())
    return invented.toUpperCase();
  return original === original.toLowerCase() ? invented.toLowerCase() : invented;
};

// An address keeps a number if it had one, with its digits changed: «Calle 1 2111».
const numberOf = (original: string, random: () => number): string => {
  const number = /\d+/.exec(original)?.[0];
  return number === undefined ? "" : ` ${sampleDigits.change(number, random)}`;
};

export const sampleInventor = (random: () => number): SampleInventor => {
  const memo = new Map<string, string>();
  const counts = new Map<string, number>();
  const once = (kind: string, original: string, make: (count: number) => string): string => {
    const key = `${kind}:${original.trim().toLowerCase()}`;
    const known = memo.get(key);
    if (known !== undefined) return known;
    const count = (counts.get(kind) ?? 0) + 1;
    counts.set(kind, count);
    memo.set(key, make(count));
    return memo.get(key) as string;
  };
  return {
    digits: (run) => once("digits", run, () => sampleDigits.run(run, random)),
    email: (address) => once("email", address, (count) => `contacto${count}@ejemplo.com`),
    named: (kind, original) => {
      const number = (): string => (kind === "Calle" ? numberOf(original, random) : "");
      return cased(
        original,
        once(kind, original, (count) => `${kind} ${count}${number()}`),
      );
    },
  };
};
