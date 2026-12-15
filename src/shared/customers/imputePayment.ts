// What a payment pays of each purchase, oldest first (RF-CC-05).
export interface PurchaseDebt {
  date: string;
  debt: number;
}

export interface Imputation extends PurchaseDebt {
  paid: number;
}

// RF-CC-05: the payment goes to the oldest purchase first; what is left goes on to the next one.
export const imputePayment = (purchases: PurchaseDebt[], amount: number): Imputation[] => {
  let left = amount;
  return purchases.map((purchase) => {
    const paid = Math.max(0, Math.min(purchase.debt, left));
    left -= paid;
    return { ...purchase, paid };
  });
};
