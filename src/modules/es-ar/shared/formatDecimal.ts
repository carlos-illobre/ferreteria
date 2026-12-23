// es-AR decimal comma, as many decimals as the number has: 12.5 → "12,5".
export const formatDecimal = (value: number): string => String(value).replace(".", ",");
