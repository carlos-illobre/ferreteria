// RF-IN-09, ADR-0067 §1: how many a pack brings, from its price and each one's, rounded to cents. Several sizes fit (5000 or
// 5001 for a box of screws): the roundest is the real one. null: one, or the two prices do not go together.

// Half a cent in ten-thousandths, with slack.
const halfCentE4 = 51;

export const packFromPrices = (packE4: number, unitE4: number): number | null => {
  if (!(packE4 > 0 && unitE4 > halfCentE4)) return null;
  const fewest = Math.ceil(packE4 / (unitE4 + halfCentE4));
  const most = Math.floor(packE4 / (unitE4 - halfCentE4));
  const round = [100_000, 10_000, 1000, 100, 10, 1].map((step) => Math.ceil(fewest / step) * step);
  const size = round.find((candidate) => candidate <= most) ?? null;
  return size === 1 ? null : size;
};
