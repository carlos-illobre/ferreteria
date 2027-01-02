// RF-LP-09 ADR-0067 §4: a code kept as a number loses its zeros in front («00101», 101): it is the same product when only one of each
// list may be it. In doubt, they are two.
const bareOf = (code: string): string | null => (/^\d+$/.test(code) ? code.replace(/^0+(?=\d)/, "") : null);

// By its number, the only code that has it.
const onlyByNumber = (codes: Iterable<string>): Map<string, string> => {
  const found = new Map<string, string>();
  const twice = new Set<string>();
  for (const code of codes) {
    const bare = bareOf(code);
    if (bare === null) continue;
    if (found.has(bare)) twice.add(bare);
    found.set(bare, code);
  }
  for (const bare of twice) found.delete(bare);
  return found;
};

// The code of `mine` that each one of `others` is; the ones that are none, as they are.
export const sameCodes = (others: string[], mine: string[]): ((other: string) => string) => {
  const own = new Set(mine);
  const [byNumber, theirs] = [onlyByNumber(own), onlyByNumber(new Set(others))];
  return (other) => {
    if (own.has(other)) return other;
    const bare = bareOf(other);
    if (bare === null || theirs.get(bare) !== other) return other;
    return byNumber.get(bare) ?? other;
  };
};
