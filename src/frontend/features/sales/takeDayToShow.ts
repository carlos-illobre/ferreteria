// RF-SC-34: «Ver cuáles» opens Ventas del día with ?day=<ISO day>; the address loses it once taken.
import * as v from "valibot";
import { isoDaySchema } from "@modules/es-ar/shared/isoDaySchema";
import { takeFromAddress } from "./takeFromAddress";

export const takeDayToShow = (): string | null => {
  const day = takeFromAddress("day");
  return v.is(isoDaySchema, day) ? day : null;
};
