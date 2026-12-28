// Whether something that lasts lastsMs, until that instant, is still good now (S11): it has not run out, nor has more left
// than it ever lasts, which only a clock that was ahead when it was given, and is back, may leave.
export const stillLasts = (until: number, lastsMs: number, now: Date): boolean => {
  const left = until - now.getTime();
  return left > 0 && left <= lastsMs;
};
