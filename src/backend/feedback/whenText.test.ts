// When a report was sent, as Sugerencias lists it (CU-17: «quién, cuándo y pantalla de origen»).
import { expect, it } from "vitest";
import { whenText } from "./whenText";

// Wednesday 16 Dec 2026, 12:00 in Argentina.
const now = new Date("2026-12-16T15:00:00.000Z");

it.each([
  ["the same day", "2026-12-16T13:12:00.000Z", "Hoy, 10:12"],
  [
    "after midnight in Argentina, though still the day before in UTC",
    "2026-12-16T03:05:00.000Z",
    "Hoy, 00:05",
  ],
  ["the day before", "2026-12-15T20:25:00.000Z", "Ayer, 17:25"],
  ["within the week, by its weekday", "2026-12-14T14:30:00.000Z", "Lunes, 11:30"],
  ["a week ago or more, by its date", "2026-12-09T12:12:00.000Z", "09/12, 09:12"],
])("CU-17: a report sent %s says when on the shop's clock", (_, at, text) => {
  expect(whenText(new Date(at), now)).toBe(text);
});
