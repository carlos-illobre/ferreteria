// RNF-30 RF-RS-09: a name is what everybody reads in it: nothing that looks empty, hidden or like another letter.
import { describe, expect, it } from "vitest";
import { employee, inWrite, payrollDb, refusal, requireMail } from "./payrollFixtures";
import { readEmployees } from "./readPeople";
import { saveEmployee } from "./saveEmployee";

describe("the name of an employee", () => {
  it.each<[string, object]>([
    ["a name of blanks no one sees", { name: "\u3164\u3164" }],
    ["a name of empty Braille", { name: "\u2800" }],
    ["a name of marks piled up", { name: "A\u0336\u0336\u0336na" }],
    ["letters of another alphabet that look like ours", { name: "Ej\u0435mplo, Ana" }],
    ["full-width letters", { name: "Ｅｊｅｍｐｌｏ, Ana" }],
    ["two letters drawn as one", { name: "O\uFB01cina, Ana" }],
    ["small capitals", { name: "\u1D00na" }],
    ["the long s of old print", { name: "Lui\u017F" }],
    ["a drawing", { name: "Ana \u{1F600}" }],
    ["only signs", { name: "-, -" }],
  ])("RNF-30: refuses %s", async (_, changes) => {
    const db = await payrollDb();
    const data = { ...employee, ...changes };
    const saving = { id: "ana", seen: 1, data };
    const odd = inWrite(db, (write) => saveEmployee(write, saving, { openFrom: null, requireMail }));
    expect(await refusal(odd)).toBe("400 payslip_invalid_value");
  });

  it("RNF-30: a name written with loose accents or odd spaces is kept as everybody writes it", async () => {
    const db = await payrollDb();
    const data = { ...employee, name: " N\u0303andu\u0301,\u00a0 Mari\u0301a  O’Higgins " };
    await inWrite(db, (write) =>
      saveEmployee(write, { id: "ana", seen: 1, data }, { openFrom: null, requireMail }),
    );
    expect(await readEmployees(db)).toMatchObject([{ name: "Ñandú, María O’Higgins" }]);
  });

  it.each(["Nguy\u1ec5n, Ana", "Ionu\u021b, Ana", "Tomi\u0219, Ana"])(
    "RF-RS-09: «%s» is a real surname",
    async (name) => {
      const db = await payrollDb();
      const saving = { id: "ana", seen: 1, data: { ...employee, name } };
      await inWrite(db, (write) => saveEmployee(write, saving, { openFrom: null, requireMail }));
      expect(await readEmployees(db)).toMatchObject([{ name }]);
    },
  );

  it("RNF-30: the accent keys, typed for an apostrophe, are one", async () => {
    const db = await payrollDb();
    const data = { ...employee, name: "D\u00b4Angelo, Ana O`Higgins" };
    await inWrite(db, (write) =>
      saveEmployee(write, { id: "ana", seen: 1, data }, { openFrom: null, requireMail }),
    );
    expect(await readEmployees(db)).toMatchObject([{ name: "D'Angelo, Ana O'Higgins" }]);
  });
});
