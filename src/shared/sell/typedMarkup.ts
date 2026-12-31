// RF-PR-02: the % of profit typed in «Otro»: any whole number from 0 to 1000. null: it is not one. Strict: a price never comes
// out of half of what was typed («12abc», «33,5»).
const largest = 1000;

export const typedMarkup = (text: string): number | null => {
  const typed = text.trim();
  const value = /^\d+$/.test(typed) ? Number(typed) : largest + 1;
  return value <= largest ? value : null;
};
