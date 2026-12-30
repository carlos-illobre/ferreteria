// RF-CR-07 ADR-0062 §1: the mail's text as HTML, for the readers that show it: the same words, paragraph by paragraph, so both always say the same. Only an https address
// alone on its line is a link, and its text is the address itself: a name with one inside links nothing. No picture, no style, nothing asked from anywhere.
const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escaped = (text: string): string => text.replace(/[&<>"]/g, (letter) => String(entities[letter]));

const lineOf = (line: string): string => {
  const safe = escaped(line);
  return /^https:\/\/\S+$/.test(line) ? `<a href="${safe}">${safe}</a>` : safe;
};

export const htmlOf = (text: string): string => {
  const paragraphs = text.split(/(?:\r?\n){2,}/).map((paragraph) => {
    const lines = paragraph.split(/\r?\n/).map(lineOf);
    return `<p>${lines.join("<br>")}</p>`;
  });
  return `<!doctype html><html><head><meta charset="utf-8"></head><body>${paragraphs.join("")}</body></html>`;
};
