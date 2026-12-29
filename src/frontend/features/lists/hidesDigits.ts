// RF-VP-15: whether a cell of a sheet has a price, so the eye hides its digits: a number, or a text with a currency or a
// percentage («$ 1.234,50 + IVA», «USD 5 el par», «45 dólares») or with cents and what they are for («1.234,50 c/u»).
const currency = /[$€£%]|\b(?:usd|ars|eur)\b|\d\s*(?:pesos|d[oó]lares|euros)\b/i;
const cents = /\d,\d{2}\s*(?:c\/u|\+\s*iva)/i;

export const hidesDigits = (text: string, isNumber: boolean): boolean =>
  isNumber || (/\d/.test(text) && (currency.test(text) || cents.test(text)));
