// What an error message keeps (ADR-0052 §4, RF-AN-05). Hidden as «…», cut to max: what is between quotes of any kind,
// from the first one to the last (a message of JSON.parse brings the text it read, with its own quotes inside), also
// left open; text in single quotes, but the property's name in «(reading 'total')»; emails, also encoded or with
// spaces; web addresses, any with a query and paths; keys by how they start; anything of 20 characters or more with a
// digit, or of 32, without spaces; numbers of 4 digits or more, whatever separates them (a phone, a document, an IP
// address). Characters that turn the text around are taken out. A name on its own cannot be told apart: no message of
// the host's may carry one. Applying it again changes nothing, so the screen and the server may both pass it.
type Hidden = readonly [pattern: RegExp, mark: string | ((found: string) => string)];

const hidden: readonly Hidden[] = [
  [/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, ""],
  [/["“”„«»`][^]*["“”„«»`]|["“”„«»`][^]*$/g, '"…"'],
  // An apostrophe inside a word («can't») neither opens nor closes the text.
  [/‘[^]*’|‘[^]*$/g, "'…'"],
  [
    /(\((?:reading|setting) '[\w$]+'\))|(^|[^\p{L}\p{N}_])'(?:[^']|'(?=[\p{L}\p{N}_]))*(?:'|$)/gu,
    (found) => (found.startsWith("(") && found.endsWith(")") ? found : found.replace(/'[^]*$/, "'…'")),
  ],
  [/[a-z][a-z\d+.-]*:\/\/\S+|\bwww\.\S+|\/\S*\?\S*/gi, "…"],
  [/[\p{L}\p{N}_.+%-]+\s?(?:@|%40)\s?[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)*/gu, "…"],
  [/\b(?:sk-|gh[opsu]_|github_pat_|GOCSPX-|AIza|ya29\.|xox[abp]-|eyJ|Bearer\s+[^\s…])\S*/g, "…"],
  [/\/[^\s/]+\/\S*|\b[a-z]:\\\S+/gi, "…"],
  [/[\p{L}\p{N}_+/=.-]{20,}/gu, (found) => (found.length >= 32 || /\p{N}/u.test(found) ? "…" : found)],
  [/\b[\da-f]{0,4}(?::[\da-f]{0,4}){2,}/gi, "…"],
  [/\p{Nd}(?:[\s.,/()'’:_\p{Pd}]{0,3}\p{Nd}){3,}/gu, "…"],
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
