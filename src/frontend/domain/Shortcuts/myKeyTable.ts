// RF-TE-27: the shortcuts of what the signed-in person may do: those of the screens they can open, and of each only
// the actions whose button they have. Read while rendering, it follows their permissions.
import { appPlace } from "@modules/shortcuts/shared/types";
import { canDo } from "../Access/canDo";
import type { KeyPlace } from "./keyPlace";
import { keyTable } from "./keyTable";

// canOpenPlace: the app's menu knows what opens each screen.
export const myKeyTable = (canOpenPlace: (id: string) => boolean): KeyPlace[] =>
  keyTable
    .filter(({ id }) => id === appPlace || canOpenPlace(id))
    .map((place) => ({ ...place, actions: place.actions.filter(({ needs = [] }) => canDo(...needs)) }))
    .filter(({ actions }) => actions.length > 0);
