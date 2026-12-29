// RF-VP-15: whether a cell of a sheet has a price, so the eye hides its digits: a number, or a text with a currency or a
// percentage («$ 1.234,50 + IVA», «USD 5 el par», «45 dólares»), with thousands and cents («de 1.234,50 a 1.300,00») or
// with cents and what they are for («980,00 c/u»).
const currency = /[$€£%]|\b(?:usd|ars|eur|dls)\b|\d\s*(?:pesos?|d[oó]lar(?:es)?|euros?)\b/i;
const cents = /\d\.\d{3},\d{2}(?!\d)|\d,\d{2}\s*(?:c\/u|\+\s*iva)/i;

export const hidesDigits = (text: string, isNumber: boolean): boolean =>
  isNumber || (/\d/.test(text) && (currency.test(text) || cents.test(text)));
