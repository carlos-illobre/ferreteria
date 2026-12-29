// RF-RS-32: each part of a whole as a percentage with two decimals, adding up to exactly 100: what rounding down leaves goes, a
// hundredth each, to those that lost the most.
export const percentsOf = (parts: readonly number[]): string[] => {
  const whole = parts.reduce((sum, part) => sum + part, 0);
  const shares = parts.map((part, at) => {
    const exact = (part / whole) * 10_000;
    return { at, hundredths: Math.floor(exact), lost: exact - Math.floor(exact) };
  });
  const left = 10_000 - shares.reduce((sum, { hundredths }) => sum + hundredths, 0);
  const lucky = new Set(
    shares
      .toSorted((one, other) => other.lost - one.lost)
      .slice(0, left)
      .map(({ at }) => at),
  );
  return shares.map(({ at, hundredths }) => {
    const total = hundredths + (lucky.has(at) ? 1 : 0);
    return `${(total / 100).toFixed(2).replace(".", ",")} %`;
  });
};
