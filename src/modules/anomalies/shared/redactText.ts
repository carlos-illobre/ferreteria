// What an error message keeps (ADR-0052 §4, RF-AN-05): emails, web addresses, numbers of 4 digits or more and the text
// between double quotes (where JavaScript's messages copy data: JSON.parse, constraints) become «…», cut to max.
// Applying it again changes nothing, so the screen and the server may both pass it.
const hidden: readonly [RegExp, string][] = [
  [/"[^"]*"/g, '"…"'],
  [/\b[a-z][a-z\d+.-]*:\/\/\S+|\bwww\.\S+/gi, "…"],
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)*/g, "…"],
  [/\d{4,}/g, "…"],
];

export const redactText = (text: string, max: number): string =>
  hidden.reduce((kept, [pattern, mark]) => kept.replace(pattern, mark), text).slice(0, max);
