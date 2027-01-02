// RF-LP-21 RF-LP-22 ADR-0067 §5: a datum a person settled comes from another cell, or from none: where it is goes with it, because what is saved is
// compared with that cell.
import type { ProductDatum, ProductPlace } from "../parsedList";
import type { Product } from "./causeTypes";

type Placed = Partial<Pick<ProductPlace, "price" | "offer" | "columns" | "far">>;

// from: where the datum is now; undefined: nowhere.
export const placedAs = (product: Product, datum: ProductDatum, from: Placed = {}): Product => {
  const { place } = product;
  if (!place) return product;
  const now: Required<Placed> = { price: null, offer: null, columns: {}, far: {}, ...from };
  const own: ProductPlace = {
    ...place,
    ...(datum === "price" || datum === "offer" ? { [datum]: now[datum] } : {}),
    columns: { ...place.columns, [datum]: now.columns[datum] },
    far: { ...place.far, [datum]: now.far[datum] },
  };
  return { ...product, place: own };
};
