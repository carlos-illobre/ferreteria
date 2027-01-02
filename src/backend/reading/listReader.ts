// ADR-0034 §9: the list of a document read while its JSON is still being written: each element of the list under `key`, at the
// first level, is given once it is closed, never half a number nor half a name. A preview: the whole answer is parsed and
// checked apart, whatever this one saw. So what it does not understand (broken JSON, an element longer than mostLetters)
// only silences it, and it keeps no more than one element. What goes before the list (a text, a number) is given too, whole.
export interface ListReaderSetup {
  key: string;
  mostElements: number;
  mostLetters: number;
  onElement: (element: unknown) => void;
  onField?: (name: string, value: unknown) => void;
}

interface Reading extends ListReaderSetup {
  // The key as it is written, with its quotes.
  listName: string;
  depth: number;
  isInString: boolean;
  isEscaped: boolean;
  isInList: boolean;
  isQuiet: boolean;
  given: number;
  // The last text, as it is written; past the length of any name it is none.
  name: string;
  // The key whose value comes.
  current: string;
  // What came of it, while it is no list nor object.
  isInValue: boolean;
  value: string;
  // What came of the element, from its first brace; empty between two.
  element: string;
}

// Broken, it silences it.
const parse = (at: Reading, written: string, take: (value: unknown) => void): void => {
  try {
    take(JSON.parse(written));
  } catch {
    at.isQuiet = true;
  }
};

const give = (at: Reading): void => {
  const written = at.element;
  at.element = "";
  at.given += 1;
  at.isQuiet = at.given === at.mostElements;
  parse(at, written, at.onElement);
};

const giveField = (at: Reading): void => {
  const { value, current, isInValue } = at;
  at.isInValue = false;
  if (isInValue) parse(at, value, (read) => at.onField?.(current.slice(1, -1), read));
};

const open = (at: Reading, char: string): void => {
  at.isInValue = false;
  at.depth += 1;
  if (at.depth === 2) at.isInList = char === "[" && at.current === at.listName;
  if (at.depth === 3 && at.isInList) at.element = char;
};

const close = (at: Reading): void => {
  giveField(at);
  at.depth -= 1;
  if (at.depth === 2 && at.isInList) give(at);
  // The list is over, or the document.
  if (at.depth < (at.isInList ? 2 : 1)) at.isQuiet = true;
};

const outside: Record<string, (at: Reading, char: string) => void> = {
  '"': (at) => {
    at.isInString = true;
    at.name = '"';
  },
  ":": (at) => {
    if (at.depth !== 1) return;
    at.current = at.name;
    at.isInValue = true;
    at.value = "";
  },
  ",": giveField,
  ...{ "{": open, "[": open, "}": close, "]": close },
};

const mostName = 40;

const inside = (at: Reading, char: string): void => {
  if (at.name.length < mostName) at.name += char;
  if (char === '"' && !at.isEscaped) at.isInString = false;
  at.isEscaped = char === "\\" && !at.isEscaped;
};

const follow = (at: Reading, char: string): void => {
  if (at.isInString) inside(at, char);
  else outside[char]?.(at, char);
};

const readChar = (at: Reading, char: string): void => {
  if (at.element) at.element += char;
  const { isInValue } = at;
  follow(at, char);
  // Neither its colon nor what ends it.
  if (isInValue && at.isInValue) at.value += char;
  if (at.element.length + at.value.length > at.mostLetters) at.isQuiet = true;
};

const beginning = {
  ...{ depth: 0, given: 0, name: "", current: "", element: "", value: "" },
  ...{ isInString: false, isEscaped: false, isInList: false, isQuiet: false },
  ...{ isInValue: false },
};

// The pieces of the text in order, cut anywhere: inside a name, a number, an escape or a letter of two halves.
export const listReader = (setup: ListReaderSetup): ((piece: string) => void) => {
  const at: Reading = { ...setup, ...beginning, listName: JSON.stringify(setup.key) };
  return (piece) => {
    for (const char of piece) {
      if (at.isQuiet) return;
      readChar(at, char);
    }
  };
};
