// RF-TE-20: whether a combination, written as comboOf writes it, is a shortcut a person can choose: Alt and a letter, a
// digit or the dot, but D, E and F, which are the browser's. Apart from allowed.ts, which also says why not: whoever only
// reads what was chosen loads little.
const chosen = /^Alt\+[A-CG-ZÑ\d.]$/;

export const canBeChosen = (keys: string): boolean => chosen.test(keys);
