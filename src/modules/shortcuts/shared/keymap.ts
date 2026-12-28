// RF-TE-25, RF-TE-28: the key of each action, from the host's table with what the person changed on top. Two actions
// clash with the same key in the same place, or when one of them is of the whole app.
import { appPlace, type Choice, type ShortcutAction, type ShortcutPlace } from "./types";

// By the action's id; null: no key.
export type Keymap = Record<string, string | null>;

export interface Row {
  place: string;
  action: ShortcutAction;
}

export const rowsOf = (table: readonly ShortcutPlace[]): Row[] =>
  table.flatMap(({ id, actions }) => actions.map((action) => ({ place: id, action })));

export const isShared = (one: string, other: string): boolean =>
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
