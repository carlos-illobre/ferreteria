// RF-RS-63: the months a change may count from: the one before this (its receipt is made at the start of this one), this one and the
// next, as many as asked.
export const monthsFrom = (month: string, count: number): string[] => {
  const before = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 2;
  return Array.from({ length: count }, (_, step) => {
    const at = before + step;
    return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}`;
  });
};
