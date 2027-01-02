// RF-LP-09 RF-LP-21 ADR-0067 §8: whether each code is still the same product: names that slid against their codes, one that is another thing, and a
// product that came with another code, which would lose its stock.
import type { Product } from "./causeTypes";
import type { InForceProduct } from "./inForce";
import { askWhole } from "./leftCauses";
import { isSameName, nameKey } from "./nameWords";
import { raise, unsettled, type Doubt } from "./raise";
import { caseOf, type Settling } from "./settling";

export interface Recoded {
  from: string;
  to: string;
}

// By its name, the only one that has it.
const onlyByName = <Item extends { name: string }>(items: Item[]): Map<string, Item> => {
  const found = new Map<string, Item>();
  const twice = new Set<string>();
  for (const item of items) {
    const key = nameKey(item.name);
    if (found.has(key)) twice.add(key);
    found.set(key, item);
  }
  for (const key of [...twice, ""]) found.delete(key);
  return found;
};

interface Pair {
  before: InForceProduct;
  product: Product;
}

const pairsOf = ({ products, before }: Settling): Pair[] => {
  const now = onlyByName([...products.values()]);
  return [...onlyByName([...before.values()])].flatMap(([key, one]) => {
    const product = now.get(key);
    if (!product || products.has(one.code) || before.has(product.code)) return [];
    return [{ before: one, product }];
  });
};

// What a person said of that very row; undefined: nothing.
const isSaidSame = ({ rulings }: Settling, rowKey: string): boolean | undefined => {
  const said = rulings.findLast(({ kind, rowKeys }) => kind === "recoded" && rowKeys.includes(rowKey));
  return said && said.choice.kind === "yes";
};

// From here on, that product is compared with the one it was. Returns the ones a person said are the same.
export const recodedCauses = (settling: Settling): Recoded[] => {
  const pairs = pairsOf(settling).map((pair) => {
    const shown = caseOf(settling, pair.product);
    return { ...pair, shown, isSame: isSaidSame(settling, shown.rowKey) };
  });
  const open = pairs.filter(({ isSame }) => isSame === undefined);
  askWhole(settling, {
    ...{
      kind: "recoded",
      reason: "El código no estaba en la lista de antes, y el nombre sí, con otro código.",
    },
    cases: open.map(({ shown, before }) => ({ ...shown, beforeE4: before.priceE4 })),
    titles: open.map(({ before, product }) => `${before.code} → ${product.code}`),
  });
  return pairs
    .filter(({ isSame }) => isSame)
    .map(({ before, product }) => {
      settling.before.delete(before.code);
      settling.before.set(product.code, { ...before, code: product.code });
      return { from: before.code, to: product.code };
    });
};

const nameBefore = ({ before }: Settling, { code }: Product): string | undefined => before.get(code)?.name;

export const nameCauses = (settling: Settling): void => {
  const others = new Set([...settling.before.values()].map(({ name }) => nameKey(name)));
  const renamed = unsettled(settling, "name").filter((product) => {
    const before = nameBefore(settling, product);
    return before !== undefined && nameKey(before) !== nameKey(product.name);
  });
  const isOthers = ({ name }: Product): boolean => others.has(nameKey(name));
  const ask = (key: string, reason: string, products: Product[]): void => {
    const shown: Doubt["shown"] = (product) => ({ first: nameBefore(settling, product) as string });
    raise(settling, { key, kind: "renamed", datum: "name", reason, products, shown });
  };
  ask(
    "renamed other",
    "El código tiene el nombre que tenía otro producto: los nombres o los códigos pueden estar corridos.",
    renamed.filter(isOthers),
  );
  ask(
    "renamed",
    "El código ya no tiene el mismo nombre que en la lista de antes.",
    renamed.filter(
      (product) => !isOthers(product) && !isSameName(nameBefore(settling, product) as string, product.name),
    ),
  );
};
