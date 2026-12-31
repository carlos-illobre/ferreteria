// RF-VE-16: the letters that go alone in a text already folded, without its measures: the T of «llave T 10», both of «tee H-H». They
// tell a product from another, so they count; the ones that may only join two words are kept apart.
export interface Letters {
  letters: string[];
  // «ramal y pvc»: the letter, or «and».
  joining: string[];
}

// The words before which each one joins. «a» and «o» do before anything, a number too («a 90°»).
const joins: Readonly<Record<string, RegExp>> = { a: /./, o: /./, y: /^[a-z]{2}/, e: /^h?i/, u: /^h?o/ };
const always = new Set(["a", "o"]);
const named = new Set(["tipo", "clase"]);

const isJoining = (tokens: readonly string[], at: number): boolean => {
  const [before, letter, after] = ["", ...tokens, ""].slice(at, at + 3) as [string, string, string];
  return joins[letter]?.test(after) === true && !named.has(before);
};

// tokens: its words, letters and, where a measure was, «0».
export const readLetters = (tokens: readonly string[]): Letters => {
  const read: Letters = { letters: [], joining: [] };
  for (const [at, token] of tokens.entries()) {
    // The «x» is of the measures.
    if (!/^[a-wyz]$/.test(token)) continue;
    if (!isJoining(tokens, at)) read.letters.push(token);
    else if (!always.has(token)) read.joining.push(token);
  }
  return read;
};
