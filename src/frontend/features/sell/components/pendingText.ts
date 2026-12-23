// CU-09
// RF-PR-03: «Falta el precio de 1 producto» / «… de 2 productos».
import { countText } from "@modules/es-ar/shared/countText";

export const pendingText = (count: number): string => `Falta el precio de ${countText(count, "producto")}`;

// The same, short enough for the phone bar's button, next to the total: «Falta 1 precio» / «Faltan 2 precios».
export const shortPendingText = (count: number): string =>
  `${count === 1 ? "Falta" : "Faltan"} ${countText(count, "precio")}`;
