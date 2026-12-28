// RF-TE-26, RF-AU-19: the name of an action with its screen, never its id.
import { expect, it } from "vitest";
import { shortcutName } from "./shortcutName";

it.each([
  ["sell.charge", "Cobrar, en Vender"],
  ["app.menu", "Ir al menú, en toda la aplicación"],
  ["gone.thing", "Una acción que ya no existe"],
])("RF-AU-19: %s reads «%s»", (id, name) => {
  expect(shortcutName(id)).toBe(name);
});
