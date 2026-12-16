// Whether a product is under its minimum stock (RF-IN-07).
import type { StockPlace } from "./types";

// RF-IN-07: a counted product under its minimum is suggested in the next order to its supplier.
export const isBelowMinStock = (stock: number | null, place: StockPlace): boolean =>
  stock !== null && place.minStock !== null && stock < place.minStock;
