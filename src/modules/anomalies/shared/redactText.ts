// What an error message keeps (ADR-0052 §4, RF-AN-05). Hidden as «…», cut to max: emails; web addresses and any address
// with a query; quoted text, also one left open (where JavaScript's messages copy data: JSON.parse, constraints, file
// names), but the property's name in «(reading 'total')»; anything of 20 characters or more with a digit and no spaces
// (keys, tokens, ids, paths with ids); numbers of 4 digits or more, also with separators (a phone, a document, an IP
// address). Applying it again changes nothing, so the screen and the server may both pass it.
type Hidden = readonly [pattern: RegExp, mark: string | ((found: string) => string)];

const hidden: readonly Hidden[] = [
  [/"(?:\\[^]|[^"])*(?:"|$)/g, '"…"'],
  [/`[^`]*(?:`|$)/g, "`…`"],
  // An apostrophe inside a word («can't») neither opens nor closes the text.
  [
    /(\((?:reading|setting) '[\w$]+'\))|(^|\W)'(?:[^']|'(?=\w))*(?:'|$)/g,
    (found) => (found.startsWith("(") && found.endsWith(")") ? found : found.replace(/'[^]*$/, "'…'")),
  ],
  [/\b[a-z][a-z\d+.-]*:\/\/\S+|\bwww\.\S+|\/\S*\?\S*/gi, "…"],
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)*/g, "…"],
  [/[\w+/=.-]{20,}/g, (found) => (/\d/.test(found) ? "…" : found)],
  [/\d(?:[ .,/()-]?\d){3,}/g, "…"],
];

// Longer than this, the rest is dropped before looking for anything, with the word it cuts: an endless message never
// holds the server.
const readUpTo = 2000;

const readable = (text: string): string =>
  text.length > readUpTo ? text.slice(0, readUpTo).replace(/\S+$/, "") : text;

export const redactText = (text: string, max: number): string =>
  hidden
    .reduce(
      (kept, [pattern, mark]) =>
        kept.replace(pattern, (found) => (typeof mark === "string" ? mark : mark(found))),
      readable(text),
    )
    .slice(0, max);
