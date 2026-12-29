// RF-RS-09: a day or a month typed with or without bars.
import { describe, expect, it } from "vitest";
import { employeeOf } from "./employeeOf";
import { tidied } from "./tidied";

describe("a date typed any way", () => {
  it.each([
    ["day", "12122026", "12/12/2026"],
    ["day", "1-3-20", "01/03/2020"],
    ["day", "31022026", "31022026"],
    ["month", "122026", "12/2026"],
    ["taxId", "27000000014", "27000000014"],
  ] as const)("RF-RS-09: leaving the box, a %s «%s» reads «%s»", (kind, typed, shown) => {
    expect(tidied(kind, typed)).toBe(shown);
  });

  it("RF-RS-09: the day somebody started may be typed without bars", () => {
    const draft = { ...{ surname: "Ejemplo", firstName: "Ana", taxId: "27000000014", file: "1", email: "" } };
    expect(employeeOf({ ...draft, startedOn: "12122026", businessId: "shop" }, null)?.startedOn).toBe(
      "2026-12-12",
    );
  });
});
