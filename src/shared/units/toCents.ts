// ADR-0023: an amount in pesos in cents, the integer the *_cents columns keep (totals, payments, cash).
export const toCents = (pesos: number): number => Math.round(pesos * 100);
