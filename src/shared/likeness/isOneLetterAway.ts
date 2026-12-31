// RF-VE-16: whether two words differ in one letter: another one, one more or one less.
const isApart = (short: string, long: string): boolean => {
  let at = 0;
  while (at < short.length && short[at] === long[at]) at += 1;
  return short.slice(short.length === long.length ? at + 1 : at) === long.slice(at + 1);
};

export const isOneLetterAway = (one: string, other: string): boolean => {
  if (one === other || Math.abs(one.length - other.length) > 1) return false;
  return one.length < other.length ? isApart(one, other) : isApart(other, one);
};
