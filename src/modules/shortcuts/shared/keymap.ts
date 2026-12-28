// RF-TE-25, RF-TE-26, RF-TE-28: the key of each action, from the host's table with what the person changed on top, and how
// a change is made. Two actions clash with the same key in the same place, or when one of them is of the whole app.
import { appPlace, type Choice, type ShortcutAction, type ShortcutPlace } from "./types";

// By the action's id; null: no key.
export type Keymap = Record<string, string | null>;

interface Row {
  place: string;
  action: ShortcutAction;
}

const rowsOf = (table: readonly ShortcutPlace[]): Row[] =>
  table.flatMap(({ id, actions }) => actions.map((action) => ({ place: id, action })));

const isShared = (one: string, other: string): boolean =>
  one === other || one === appPlace || other === appPlace;

// The person's keys first: a key of the table that clashes with one of them is left without a key.
export const resolveKeymap = (table: readonly ShortcutPlace[], choices: readonly Choice[]): Keymap => {
  const keymap: Keymap = {};
  const taken: { keys: string; place: string }[] = [];
  const give = ({ place, action }: Row, keys: string | null): void => {
    const isFree = !taken.some((one) => one.keys === keys && isShared(one.place, place));
    keymap[action.id] = isFree ? keys : null;
    if (keys !== null && isFree) taken.push({ keys, place });
  };
  const chosen = new Map(choices.map(({ action, keys }) => [action, keys]));
  const isChosen = ({ action }: Row): boolean => chosen.has(action.id);
  const rows = rowsOf(table);
  for (const row of rows.filter(isChosen)) give(row, chosen.get(row.action.id) ?? null);
  for (const row of rows.filter((one) => !isChosen(one))) give(row, row.action.keys);
  return keymap;
};

// The actions that already have the key asked for: one, or, for an action of the whole app, one in each screen.
export const clashOf = (
  table: readonly ShortcutPlace[],
  choices: readonly Choice[],
  asked: Choice,
): ShortcutAction[] => {
  const rows = rowsOf(table);
  const own = rows.find(({ action }) => action.id === asked.action);
  if (!own || asked.keys === null) return [];
  const keymap = resolveKeymap(table, choices);
  return rows
    .filter(({ place, action }) => keymap[action.id] === asked.keys && isShared(place, own.place))
    .map(({ action }) => action)
    .filter((action) => action !== own.action);
};

// The new choices with the key asked for, free or not: whoever had it takes the one this action leaves, if it is free
// there. Going back to the table's key is asking for it: what is the table's is no choice.
export const swapKeys = (
  table: readonly ShortcutPlace[],
  choices: readonly Choice[],
  asked: Choice,
): Choice[] => {
  const factory = new Map(rowsOf(table).map(({ action }) => [action.id, action.keys]));
  const put = (now: readonly Choice[], choice: Choice): Choice[] => [
    ...now.filter(({ action }) => action !== choice.action),
    ...(factory.get(choice.action) === choice.keys ? [] : [choice]),
  ];
  const left = resolveKeymap(table, choices)[asked.action] ?? null;
  const others = clashOf(table, choices, asked).map(({ id }) => id);
  const without = others.reduce((now, action) => put(now, { action, keys: null }), [...choices]);
  return others.reduce(
    (now, action) => {
      const given = { action, keys: left };
      return clashOf(table, now, given).length ? now : put(now, given);
    },
    put(without, asked),
  );
};
