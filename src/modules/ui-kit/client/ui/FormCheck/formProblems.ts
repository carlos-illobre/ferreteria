// RF-GE-14: what keeps a form from being saved, in words: under each box and, short, next to its main button.
export interface FormProblem {
  // Its box's id: where the cursor goes and what its text goes under.
  id: string;
  // As a sentence calls it, with its article: «el CUIL», «los básicos».
  name: string;
  // What is wrong with what it says and what to do; without it, it is missing.
  wrong?: string;
  // Said next to the button instead of its name, for what is not one box to fill in.
  line?: string;
}

// More than these are counted: each one says it under its box.
const mostNamed = 3;
const list = new Intl.ListFormat("es-AR");

const missingText = (names: readonly string[]): string => {
  const isPlural = names.length > 1 || /^(los|las) /.test(names.join(""));
  const said = names.length > mostNamed ? `${names.length} datos` : list.format(names);
  return `${isPlural ? "Faltan" : "Falta"} ${said}`;
};

export const underBox = ({ name, wrong }: FormProblem): string => wrong ?? `${missingText([name])}.`;

const namesOf = (problems: readonly FormProblem[], isMissing: boolean): string[] =>
  problems.filter(({ wrong }) => (wrong === undefined) === isMissing).map(({ name }) => name);

const sentence = (missing: readonly string[], wrong: readonly string[]): string => {
  if (missing.length === 0) return `Revisá ${list.format(wrong)}.`;
  if (wrong.length === 0) return `${missingText(missing)}.`;
  return `${missingText(missing)}${missing.length > 1 ? "," : ""} y revisá ${list.format(wrong)}.`;
};

// Null: nothing keeps it.
export const besideButton = (problems: readonly FormProblem[]): string | null => {
  if (problems.length === 0) return null;
  const own = problems.find(({ line }) => line !== undefined)?.line;
  return own ?? sentence(namesOf(problems, true), namesOf(problems, false));
};

// What a box says of itself goes before what the form knows of it: to the form, a text that cannot be read is a box left empty.
export const withOwn = (
  problems: readonly FormProblem[],
  own: ReadonlyMap<string, string>,
): FormProblem[] => {
  const known = new Set(problems.map(({ id }) => id));
  return [
    ...problems.map((one) => {
      const wrong = own.get(one.id);
      return wrong === undefined ? one : { ...one, wrong };
    }),
    ...[...own].filter(([id]) => !known.has(id)).map(([id, wrong]) => ({ id, name: "lo marcado", wrong })),
  ];
};
