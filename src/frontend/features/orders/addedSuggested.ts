// RF-IN-07: the notice once the suggested products join an order: «Se sumó 1 sugerido», «Se sumaron 4 sugeridos».
import { countText } from "@modules/es-ar/shared/countText";

export const addedSuggested = (count: number): string =>
  `${count === 1 ? "Se sumó" : "Se sumaron"} ${countText(count, "sugerido")}`;
