// RF-TE-26, RF-AU-19: a shortcut's action as a person reads it away from its screen: «Cobrar, en Vender».
import { appPlace } from "@modules/shortcuts/shared/types";
import { keyTable } from "./keyTable";

const names = new Map(
  keyTable.flatMap((place) => {
    const where = place.id === appPlace ? "toda la aplicación" : place.name;
    return place.actions.map(({ id, name }) => [id, `${name}, en ${where}`] as const);
  }),
);

// One changed long ago may have been taken out of the app since.
export const shortcutName = (id: string): string => names.get(id) ?? "Una acción que ya no existe";
