// RF-TE-25, RF-TE-26: a change of the person's keys: who has the key asked for, and the new choices. Apart from keymap, so a
// page that only uses the shortcuts does not load it.
import { isShared, resolveKeymap, rowsOf } from "./keymap";
import type { Choice, ShortcutAction, ShortcutPlace } from "./types";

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
