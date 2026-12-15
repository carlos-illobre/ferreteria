// «25.000» → 25000: what is typed in a field of pesos (dots for thousands).
export const parseAmount = (text: string): number => Number(text.replace(/\./g, "").replace(",", ".")) || 0;
