// RF-RS-17 ADR-0061 §2: base × part ÷ whole in whole cents, rounded once to the nearest cent, half a cent up; a
// negative base rounds like its opposite.

// Every number on the way is a whole one a number holds exactly.
const isExact = (base: number, part: number, whole: number): boolean =>
  [base, part, whole, 2 * Math.abs(base) * part + whole].every(Number.isSafeInteger) &&
  part >= 0 &&
  whole >= 1;

export const shareOf = (base: number, part: number, whole: number): number => {
  if (!isExact(base, part, whole)) throw new RangeError(`${base} × ${part} ÷ ${whole} is not exact in cents`);
  // The remainder says which way it goes, never a division with decimals.
  const top = 2 * Math.abs(base) * part + whole;
  const cents = (top - (top % (2 * whole))) / (2 * whole);
  return base < 0 && cents > 0 ? -cents : cents;
};
