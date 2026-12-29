// What the action made the system change, in words (RF-AU-05, ADR-0050 §1): each count of its summary, «3.000 precios
// cambiados», «12 productos nuevos»; a count no type names yet says its key.
import { countText } from "@modules/es-ar/shared/countText";

const words: Readonly<Record<string, [string, string]>> = {
  sales: ["venta", "ventas"],
  unreadable: ["venta que no se podía leer", "ventas que no se podían leer"],
  products: ["producto", "productos"],
  lines: ["renglón", "renglones"],
  corrected: ["renglón corregido", "renglones corregidos"],
  prices: ["precio cambiado", "precios cambiados"],
  newProducts: ["producto nuevo", "productos nuevos"],
  params: ["parámetro", "parámetros"],
  versionsRemoved: ["versión borrada", "versiones borradas"],
};

export const activitySummary = (counts: Readonly<Record<string, number>>): string[] =>
  Object.entries(counts).map(([key, count]) => {
    const [one, many] = words[key] ?? [key, key];
    return countText(count, one, { many, hasThousands: true });
  });
