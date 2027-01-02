// RF-CO-09: the price read is the order's before its discounts, to a cent: that invoice brings the discounts at the foot, and
// its price is no other one.
export const isPriceBefore = (price: number, priceBefore: number | undefined): boolean =>
  priceBefore !== undefined && Math.abs(Math.round(price * 100) - Math.round(priceBefore * 100)) <= 1;
