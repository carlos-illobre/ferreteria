// RF-CC-03, RF-CC-05: whether a payment is more than what is owed, by half a peso or more. What the screens say is owed is
// rounded to the peso: paying that is never more.
export const isMoreThanOwed = (amount: number, owed: number): boolean =>
  amount - owed >= 0.5 && amount > Math.round(owed);
