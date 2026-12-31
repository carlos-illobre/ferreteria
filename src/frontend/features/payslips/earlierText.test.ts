// RF-RS-09: whoever is hired again worked there before: said with its dates.
import { expect, it } from "vitest";
import { earlierText } from "./earlierText";

it("RF-RS-09: every time they worked there before, and what to answer", () => {
  expect(earlierText({})).toBeNull();
  const earlier = [
    { startedOn: "2015-03-02", leftOn: "2018-07-31" },
    { startedOn: "2021-12-01", leftOn: "2026-12-31" },
  ];
  expect(earlierText({ earlier })).toBe(
    "Ya trabajó acá, con el mismo CUIL: del 02/03/2015 al 31/07/2018 y del 01/12/2021 al 31/12/2026. Escribí desde qué fecha se cuenta la antigüedad.",
  );
  expect(earlierText({ earlier: [{ startedOn: "2015-03-02", leftOn: null }] })).toContain(
    "desde el 02/03/2015",
  );
});
