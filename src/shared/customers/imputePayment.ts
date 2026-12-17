// What a payment pays of each purchase, oldest first (RF-CC-05).
export interface PurchaseDebt {
  date: string;
  debt: number;
}

export interface Imputation extends PurchaseDebt {
  paid: number;
}

// RF-CC-05: the payment goes to the oldest purchase first; what is left goes on to the next one. Each purchase
// keeps whatever else it carries (the server's sale id).
export const imputePayment = <Purchase extends PurchaseDebt>(
  purchases: Purchase[],
  amount: number,
): (Purchase & Imputation)[] => {
  let left = amount;
  return purchases.map((purchase) => {
    const paid = Math.min(purchase.debt, left);
    left -= paid;
    return { ...purchase, paid };
  });
};
