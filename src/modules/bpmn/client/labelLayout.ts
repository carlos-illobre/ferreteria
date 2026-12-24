// The lines a name is drawn in (ADR-0051 §3): words in order, as many per line as fit in its length in letters; a
// word longer than a line is cut, so a name of 200 letters without spaces still fits its shape (RNF-30).
const piecesOf = (word: string, length: number): string[] => {
  const letters = [...word];
  return Array.from({ length: Math.ceil(letters.length / length) }, (_, at) =>
    letters.slice(at * length, (at + 1) * length).join(""),
  );
};

interface Laid {
  lines: string[];
  lastLength: number;
}

// The word joins the last line if it fits, or starts a new one.
const lay = (laid: Laid, word: string, length: number): void => {
  const wordLength = [...word].length;
  if (laid.lines.length > 0 && laid.lastLength + 1 + wordLength <= length) {
    laid.lines[laid.lines.length - 1] += ` ${word}`;
    laid.lastLength += 1 + wordLength;
    return;
  }
  laid.lines.push(word);
  laid.lastLength = wordLength;
};

function* wordsOf(text: string, length: number): Generator<string> {
  for (const [found] of text.matchAll(/\S+/g)) yield* piecesOf(found, length);
}

// One pass (S6 UI-1): each word joins the last line or starts a new one, never copying the lines so far; with
// maxLines, it stops one line past it (enough to know the text goes on), however long the text.
export const labelLayout = (
  text: string,
  lineLength: number,
  maxLines = Number.POSITIVE_INFINITY,
): string[] => {
  const length = Math.max(1, Math.floor(lineLength));
  const laid: Laid = { lines: [], lastLength: 0 };
  for (const word of wordsOf(text, length)) {
    if (laid.lines.length > maxLines) break;
    lay(laid, word, length);
  }
  return laid.lines;
};
