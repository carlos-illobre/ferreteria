// RF-IN-07, RF-VE-18: where a product is and its minimum, in the unit it is sold by now, though they were read in another.
import { productUnits } from "../sell/productUnits";
import type { SoldBy } from "../sell/types";
import type { StockPlace } from "./types";

const none: StockPlace = { location: null, minStock: null };
const unitOf = ({ unit, content }: SoldBy): SoldBy => (typeof content === "number" ? { unit, content } : {});

export const placeNow = (place: StockPlace = none, product: SoldBy): StockPlace => {
  const { location, minStock } = place;
  const min = minStock === null ? null : Math.round(minStock * productUnits(place, product) * 1000) / 1000;
  return { location, minStock: min, ...unitOf(product) };
};
