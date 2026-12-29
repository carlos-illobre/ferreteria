// RF-US-34: whether a word is another one with a single slip of the fingers: two letters swapped, one missing, one
// repeated or the key beside it. Any other difference is taken for a word of its own.
const keyRows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

// Each key touches the one after it and, in the row below (set half a key to the right), two.
const isTouching = (key: string, other: string): boolean =>
  keyRows.some((keys, row) => {
    const at = keys.indexOf(key);
    const below = keyRows[row + 1] ?? "";
    return at >= 0 && [keys.charAt(at + 1), below.charAt(at - 1), below.charAt(at)].includes(other);
  });

const isOtherKey = (wrong: string, right: string): boolean => {
  const [key, meant] = [wrong.charAt(0), right.charAt(0)];
  const isRestSame = wrong.length === right.length && wrong.slice(1) === right.slice(1);
  return isRestSame && (isTouching(key, meant) || isTouching(meant, key));
};

const isSwapped = (wrong: string, right: string): boolean =>
  right.length > 1 && wrong === right.charAt(1) + right.charAt(0) + right.slice(2);

export const isMistyped = (typed: string, meant: string): boolean => {
  if (typed === meant) return false;
  let at = 0;
  while (typed.charAt(at) === meant.charAt(at)) at++;
  const [wrong, right] = [typed.slice(at), meant.slice(at)];
  const [missing, repeated] = [right.slice(1), typed.charAt(at - 1) + right];
  return [missing, repeated].includes(wrong) || isSwapped(wrong, right) || isOtherKey(wrong, right);
};
