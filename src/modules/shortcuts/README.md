# Shortcuts module: Alt and a letter, which each person can change

For the AI agent of **another project** that wants keyboard shortcuts in its web application. Read only this folder: the
module knows nothing of the application it lives in (Ferrebress, ADR-0058), needs no framework and does not save
anything itself. Copy `src/modules/shortcuts/` as it is.

## Files and functions

```
shared/   plain TypeScript (valibot only): the host's server may import it
  types.ts          ShortcutAction, ShortcutPlace, appPlace ("app": everywhere), Choice (only what a person changed)
  combo.ts          comboOf(keyPress), normalizeCombo(text): one way to write a combination («Alt+K»)
  allowed.ts        whyNotAllowed(combo) → "browser" | "navigation" | "shape" | null (it can be chosen)
  keymap.ts         resolveKeymap(table, choices) → the key of each action; clashOf(table, choices, asked) → who has that
                    key; swapKeys(table, choices, asked) → the new choices, whoever had it taking the one left
  choicesSchema.ts  choicesSchema: what the host's route receives, with its limits; maxChoices
```

- **Allowed keys:** Alt and a letter (never D, E nor F, which are the browser's), a digit or the dot.
- **Clashes:** a key repeats in different places; one of `appPlace` repeats in none. When a new key of the table clashes
  with one a person chose, theirs wins and the other action is left without a key.
- **Back to the table's key** is `swapKeys` with that key: what equals the table is no choice, so nothing is saved of it.
