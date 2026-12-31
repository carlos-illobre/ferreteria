// CU-21 RF-AU-16 RF-GE-14: the window of the activity record says which number is out of its range.
import { describe, expect, it } from "vitest";
import { besideButton } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import type { AuditKeeping } from "@shared/audit/keepingTypes";
import { keepingProblems } from "./keepingProblems";

const data: AuditKeeping = {
  years: { value: 5, initial: 5, min: 2, max: 10 },
  checkDays: { value: 7, initial: 7, min: 1, max: 30 },
  inForce: 5,
};

describe("keepingProblems", () => {
  it("RF-AU-16: both within their range, nothing keeps it", () => {
    expect(keepingProblems(data, { years: "2", checkDays: " 30 " })).toEqual([]);
  });

  it.each([
    ["1", "7", "Revisá «Se guarda»."],
    ["5", "31", "Revisá «Se revisa cada»."],
    ["", "1,5", "Revisá «Se guarda» y «Se revisa cada»."],
  ])("RF-GE-14: with «%s» years and «%s» days it says: %s", (years, checkDays, said) => {
    expect(besideButton(keepingProblems(data, { years, checkDays }))).toBe(said);
  });

  it("RF-GE-14: its box is the one of the number, with its range", () => {
    expect(keepingProblems(data, { years: "11", checkDays: "7" })).toMatchObject([
      { id: "keeping-years", wrong: "Tiene que estar entre 2 y 10" },
    ]);
  });
});
