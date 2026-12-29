// RF-SC-34: «Ver cuáles» opens Ventas del día with ?day=<ISO day>; the address loses it once taken.
import * as v from "valibot";
import { isoDaySchema } from "@modules/es-ar/shared/isoDaySchema";

export const takeDayToShow = (): string | null => {
  const url = new URL(window.location.href);
  const day = url.searchParams.get("day");
  if (day === null) return null;
  url.searchParams.delete("day");
  history.replaceState(history.state, "", url);
  return v.is(isoDaySchema, day) ? day : null;
};
