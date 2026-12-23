// The lines a name is drawn in (ADR-0051 §3): words in order, as many per line as fit in its length in letters; a
// word longer than a line is cut, so a name of 200 letters without spaces still fits its shape (RNF-30).
const piecesOf = (word: string, length: number): string[] => {
  const letters = [...word];
  return Array.from({ length: Math.ceil(letters.length / length) }, (_, at) =>
    letters.slice(at * length, (at + 1) * length).join(""),
  );
};

export const labelLayout = (text: string, lineLength: number): string[] => {
  const length = Math.max(1, Math.floor(lineLength));
  const words = text
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word) => piecesOf(word, length));
  return words.reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && [...last].length + 1 + [...word].length <= length) {
      return [...lines.slice(0, -1), `${last} ${word}`];
    }
    return [...lines, word];
  }, []);
};
