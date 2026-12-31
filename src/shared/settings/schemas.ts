// The contract of Configuración (CU-02, RF-CF-01, ADR-0028 §3): the user's preferences and shortcuts, checked
// by the server.
import * as v from "valibot";
import { choicesSchema } from "@modules/shortcuts/shared/choicesSchema";

// Animations, palette, light or dark mode (RF-CF-01) and large text (RF-CF-28): the values of the frontend theme (ui-kit/client/theme). The mode
// is null until the user taps the sun and moon: each device then follows its own system.
export const preferencesSchema = v.object({
  isMotionOn: v.boolean(),
  palette: v.picklist(["lavender", "clay", "steel", "forest"]),
  colorMode: v.nullable(v.picklist(["light", "dark"])),
  // Left out by a page open since before it existed: what was chosen stays.
  isLargeText: v.optional(v.boolean()),
});

// RF-SC-02: «Seguir vendiendo sin internet», on the person's computers.
export const offlineChoiceSchema = v.object({ isOn: v.boolean() });

// RF-VE-15: «Confirmar antes de cobrar», on every device of the person.
export const chargeAskSchema = v.object({ isOn: v.boolean() });

// RF-TE-26, RF-TE-35: every key the person changed, the whole list each time (ADR-0058 §5).
export const shortcutsSchema = v.object({ choices: choicesSchema });
