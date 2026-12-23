// A name in the lines its shape has room for (RF-PN-02, RNF-30): a longer one ends its last line with «…». The whole
// text stays in the model and in its text box.
const ellipsis = "…";

export const clippedLines = (lines: string[], max: number, lineLength: number): string[] => {
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, Math.max(1, max));
  const last = [...(kept.at(-1) as string)].slice(0, Math.max(0, lineLength - 1)).join("");
  return [...kept.slice(0, -1), `${last}${ellipsis}`];
};
