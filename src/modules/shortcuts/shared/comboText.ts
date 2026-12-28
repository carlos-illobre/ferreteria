// P-25: apart from combo.ts: what only reads keys does not load it.
// As a person reads it: «Alt + K».
export const comboText = (combo: string): string => combo.replace("+", " + ");
