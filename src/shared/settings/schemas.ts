// The contract of Configuración (CU-02, RF-CF-01, ADR-0028 §3): the user's preferences, checked by the server.
import * as v from "valibot";

// Animations, palette and light or dark mode (RF-CF-01): the values of the frontend theme (lib/theme).
export const preferencesSchema = v.object({
  isMotionOn: v.boolean(),
  palette: v.picklist(["lavender", "clay", "steel", "forest"]),
  colorMode: v.picklist(["light", "dark"]),
});
