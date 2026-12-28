// RF-TE-35, RNF-30: what a person changed, as the host's route receives it: the whole list, bounded, each action once and
// each key one that can be chosen. An action the table no longer has passes: this does not know the table.
import * as v from "valibot";
import { whyNotAllowed } from "./allowed";
import { normalizeCombo } from "./normalizeCombo";

// Room for a table of up to 100 actions (S11 SRV-1).
export const maxChoices = 100;

const choiceSchema = v.object({
  // «place.action».
  action: v.pipe(v.string(), v.maxLength(60), v.regex(/^[a-z\d-]+\.[a-z\d-]+$/i)),
  keys: v.nullable(
    v.pipe(
      v.string(),
      v.maxLength(20),
      v.transform(normalizeCombo),
      v.check((keys) => whyNotAllowed(keys) === null),
    ),
  ),
});

export const choicesSchema = v.pipe(
  v.array(choiceSchema),
  v.maxLength(maxChoices),
  v.check((choices) => new Set(choices.map(({ action }) => action)).size === choices.length),
);
