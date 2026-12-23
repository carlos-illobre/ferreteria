// The contract of Configuración (CU-02, RF-CF-01, ADR-0028 §3): the user's preferences, checked by the server.
import * as v from "valibot";

// Animations, palette and light or dark mode (RF-CF-01): the values of the frontend theme (ui-kit/client/theme). The mode
// is null until the user taps the sun and moon: each device then follows its own system.
export const preferencesSchema = v.object({
  isMotionOn: v.boolean(),
  palette: v.picklist(["lavender", "clay", "steel", "forest"]),
  colorMode: v.nullable(v.picklist(["light", "dark"])),
});
