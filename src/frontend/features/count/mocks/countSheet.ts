import type { IconName } from "@lib/ui/index";
import type { StockPlace } from "@shared/catalog/types";
import type { CountedToday, CountFacts, CountProgress, CountSuggestion } from "@shared/count/types";

// Invented data of the mockup (docs/ux/maqueta/_fuente/pantallas/count.html LOC, MIN, SUGC, RECENT).
export const countProgress: CountProgress = { days: 30, percent: 62, counted: 318, value: 4865000 };

const place = (location: string | null, minStock: number | null = null): StockPlace => ({
  location,
  minStock,
});

export const countPlaces: Record<string, StockPlace> = {
  p1: place("Pasillo 2 · Estante C", 6),
  p3: place("Pasillo 4 · Estante A", 4),
  p4: place("Pasillo 3 · Cajón 12"),
  p5: place("Pasillo 4 · Estante A"),
  p6: place("Pasillo 1 · Estante B", 10),
  p7: place("Depósito · Rollo 3"),
};

const counted = (sold: number): CountFacts => ({ sold, countedAt: "14/11" });
const never = (sold: number): CountFacts => ({ sold, countedAt: null });

export const countFacts: Record<string, CountFacts> = {
  p1: counted(22),
  p2: never(22),
  p3: counted(22),
  p4: counted(22),
  p5: never(46),
  p6: counted(22),
  p7: counted(212),
  p8: never(31),
};

export const countedToday: CountedToday[] = [
  { productId: "p1", quantity: 7, time: "10:42" },
  { productId: "p4", quantity: 0, time: "10:38" },
  { productId: "p3", quantity: 3, time: "10:31" },
  { productId: "p6", quantity: 12, time: "10:20" },
  { productId: "p7", quantity: 85.5, time: "10:05" },
];

export const countSuggestions: CountSuggestion[] = [
  { productId: "p5", area: "Pasillo 4", sales: 46 },
  { productId: "p2", area: "Pasillo 3", sales: 38 },
  { productId: "p8", area: "Pasillo 4", sales: 31 },
];

// The mockup draws each suggestion with its product's icon (fb.js FB.products icon); «circle-dot» and
// «hash» are not in lib/ui/Icon yet, so «circle» stands in for them.
export const productIcons: Record<string, IconName> = { p2: "circle", p5: "circle", p8: "circle" };
