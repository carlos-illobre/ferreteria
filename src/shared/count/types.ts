// What Inventario exchanges with the backend (CU-11).

// RF-IN-10: how much of what sold in the last `days` is already counted, how many products and the
// value of their stock.
export interface CountProgress {
  days: number;
  percent: number;
  counted: number;
  value: number;
}

// What the screen shows of the product being counted, besides its stock.
export interface CountFacts {
  // Sold in the progress' days, in its unit.
  sold: number;
  // The last count («14/11»); null while it was never counted.
  countedAt: string | null;
}

// A product counted today, as «Contados hoy» lists it.
export interface CountedToday {
  productId: string;
  quantity: number;
  time: string;
}

// RF-IN-13: the best sellers not counted yet, near where the user is.
export interface CountSuggestion {
  productId: string;
  area: string;
  sales: number;
}
