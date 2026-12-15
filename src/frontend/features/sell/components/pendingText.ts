import { countText } from "@lib/format/countText";

// RF-PR-03: «Falta el precio de 1 producto» / «… de 2 productos».
export const pendingText = (count: number): string => `Falta el precio de ${countText(count, "producto")}`;
