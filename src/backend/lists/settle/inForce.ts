// RF-LP-07 ADR-0067 §4 §8: what a supplier has in force, as the process apart gets it to compare the new list with.
export interface InForceProduct {
  code: string;
  name: string;
  brand: string | null;
  priceE4: number;
  suggestedE4: number | null;
  // null: the general one.
  vatRateE2: number | null;
  // Where it was in its sheet; null: imported before this was kept.
  sheet: string | null;
  row: number | null;
}

export interface InForce {
  // The day its file says, and when it was imported.
  day: string | null;
  importedAt: string;
  isWithVat: boolean;
  fileHash: string | null;
  // A price of this or less is no price (RF-LP-14), in ten-thousandths.
  symbolicE4: number;
  products: InForceProduct[];
}
