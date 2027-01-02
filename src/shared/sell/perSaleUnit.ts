// RF-VE-18, RF-PR-01: a price of what the list says, per unit of sale: a bag of 25 kg at $ 50.000 is $ 2.000 per kilo. The one
// place of that sum, and never rounded: the sale's total is, once (RF-PR-06). null: sold as the list says.
export const perSaleUnit = (price: number, content: number | null): number =>
  content === null ? price : price / content;
