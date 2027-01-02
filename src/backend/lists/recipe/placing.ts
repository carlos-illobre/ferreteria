// RF-LP-21 RF-LP-22 ADR-0067 §5: each datum of a product keeps the cells it came from, or why it could not be read: a person is asked for that one,
// and the row waits. Without a code or a name there is no product.
import type { ProductDatum, ProductPlace } from "../parsedList";
import { isFilled } from "./cleanCell";
import { RowError } from "./recipeError";
import { placeIn, type RecipeRow } from "./reading";

// A datum of a product that could not be read.
export interface DatumFault {
  datum: ProductDatum;
  reason: string;
}

type ReadDatum = <Datum>(datum: ProductDatum, read: () => Datum) => Datum | null;

export interface Placing {
  read: ReadDatum;
  place: ProductPlace;
  faults: DatumFault[];
}

// Of the last datum read.
const keepCells = (
  { seen, farCells, cells, sheet, side }: RecipeRow,
  datum: ProductDatum,
  place: ProductPlace,
): void => {
  const columns = [...seen].filter((column) => isFilled(cells[column]));
  for (const column of seen) {
    side.columns.used.add(column);
    if (datum === "code") side.columns.codes.add(column);
  }
  if (columns.length) place.columns[datum] = columns.map((column) => placeIn(sheet, 0, column).column);
  if (farCells.length) place.far[datum] = [...farCells];
};

// Reads each datum and keeps the columns it came from, or why it could not.
export const placing = (row: RecipeRow): Placing => {
  const place: ProductPlace = {
    row: placeIn(row.sheet, row.at, 0).row,
    ...{ price: null, offer: null, columns: {}, far: {} },
  };
  const faults: DatumFault[] = [];
  const tried = <Datum>(datum: ProductDatum, from: () => Datum): Datum | null => {
    try {
      return from();
    } catch (error) {
      if (!(error instanceof RowError) || datum === "code" || datum === "name") throw error;
      faults.push({ datum, reason: error.message });
      return null;
    }
  };
  const read: ReadDatum = (datum, from) => {
    row.seen.clear();
    row.farCells.length = 0;
    const value = tried(datum, from);
    keepCells(row, datum, place);
    return value;
  };
  return { read, place, faults };
};
