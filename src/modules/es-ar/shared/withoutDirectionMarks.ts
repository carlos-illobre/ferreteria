// S5 UI-3: a text without the Unicode marks that turn the direction of what follows (embeddings and overrides
// U+202A–U+202E, isolates U+2066–U+2069, and the left-to-right and right-to-left marks U+200E and U+200F): a file name or
// a detail somebody else wrote can not disguise its real end. Spanish never needs them.
const marks = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

export const withoutDirectionMarks = (text: string): string => text.replace(marks, "");
