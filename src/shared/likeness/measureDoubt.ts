// RF-VE-16: whether a measure written, though the product says that same number, may be another of its measures: «cable 2,5» is not the
// «2 x 2,5», nor «clavo 1» the «2" x 1». Only then the product is shown and not chosen.
import { likenessRules } from "./likenessRules";
import type { Measure } from "./readMeasures";

export interface Taken {
  one: Measure;
  // Its place among the product's.
  at: number;
}

const notSizes = new Set<Measure["kind"]>(["count", "weight", "degree"]);

// Not the ones that name it: «N° 120», «grano 60», 3M.
const isSize = (product: readonly Measure[], at: number): boolean => {
  const { kind, isJoined, isBrand } = product[at] as Measure;
  if (isBrand || notSizes.has(kind)) return false;
  return [kind !== null, isJoined, product[at + 1]?.isJoined].some(Boolean);
};

// «2 x 2,5», «3 x 16»: a small number before another may be how many there are.
const isHowMany = ({ kind, written }: Measure): boolean =>
  kind === null && Number.isInteger(written) && written <= likenessRules.howManyMost;

interface Asked extends Taken {
  other: Measure;
  // Whether the next of the product goes with it and nobody wrote it.
  hasNext: boolean;
  // The product's sizes nobody wrote: all of them, and the ones before.
  sizes: Measure[];
  before: Measure[];
}

const doubts: ((asked: Asked) => boolean)[] = [
  ({ one, other }) => one.isBrand !== other.isBrand,
  ({ other, hasNext }) => hasNext && isHowMany(other),
  // «2,5 mm», of «2 x 2,5 mm»; not «25 m», of «1/2" x 25 m».
  ({ one, other, before }) =>
    one.kind !== null && other.isJoined && before.some(({ kind }) => kind === null || kind === one.kind),
  // A number alone is the first size.
  ({ one, other, before }) => one.kind === null && other.kind !== "degree" && before.length > 0,
  // «codo 90»: its angle, or its size.
  ({ one, other, sizes }) => one.kind === null && other.kind === "degree" && sizes.length > 0,
];

// left: the places of the ones nobody wrote.
export const measureDoubt = (
  { one, at }: Taken,
  product: readonly Measure[],
  left: ReadonlySet<number>,
): boolean => {
  const places = [...left].filter((place) => isSize(product, place));
  const measuresAt = (some: number[]): Measure[] => some.map((place) => product[place] as Measure);
  const asked = {
    ...{ one, at, other: product[at] as Measure, sizes: measuresAt(places) },
    // What names the product is not one of its sizes: «grano 60».
    before: isSize(product, at) ? measuresAt(places.filter((place) => place < at)) : [],
    hasNext: left.has(at + 1) && (product[at + 1] as Measure).isJoined,
  };
  return doubts.some((isDoubtful) => isDoubtful(asked));
};
