// RF-LP-06, RF-CO-09: what a product's list price is over its price without VAT: 1 + its VAT rate when its list
// includes VAT, else 1. A price read from a delivery note or invoice is without VAT; a cost kept against the list
// price is in the list's terms.
export const listVatFactor = (product: { is_list_with_vat: 0 | 1; vat_rate_e2: number }): number =>
  product.is_list_with_vat === 1 ? 1 + product.vat_rate_e2 / 10_000 : 1;
