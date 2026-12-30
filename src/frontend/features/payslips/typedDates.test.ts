// RF-RS-09: a day or a month typed with or without bars.
import { describe, expect, it } from "vitest";
import { employeeOf } from "./employeeOf";

describe("a date typed any way", () => {
  it("RF-RS-09: the day somebody started may be typed without bars", () => {
    const draft = { ...{ surname: "Ejemplo", firstName: "Ana", taxId: "27000000014", file: "1", email: "" } };
    expect(employeeOf({ ...draft, startedOn: "12122026", businessId: "shop" }, null)?.startedOn).toBe(
      "2026-12-12",
    );
  });
});
