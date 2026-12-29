// RF-SC-11: «Pasaron 12 horas», «Pasó 1 hora»: the limit without the server, as it is told.
import { countText } from "@modules/es-ar/shared/countText";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";

export const hoursGone = (hours: number): string =>
  hours === 1 ? `Pasó ${countText(1, "hora")}` : `Pasaron ${formatDecimal(hours)} horas`;
