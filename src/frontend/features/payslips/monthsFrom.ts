// RF-RS-63: a month and the next ones, as many as asked: the ones a change may count from start at the first without an issued receipt.
export const monthsFrom = (month: string, count: number): string[] => {
  const first = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
  return Array.from({ length: count }, (_, step) => {
    const at = first + step;
    return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}`;
  });
};
