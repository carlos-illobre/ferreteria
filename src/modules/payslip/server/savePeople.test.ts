// RF-RS-07 RF-RS-09 to RF-RS-11 RNF-30: the business and the employee are written once, and nobody writes over someone else's change.
import { describe, expect, it } from "vitest";
import { approvedLogo } from "./payslipFixtures";
import {
  business,
  employee,
  inWrite,
  payrollDb,
  payslipTestDb,
  refusal,
  requireMail,
} from "./payrollFixtures";
import { readBusinesses, readEmployees } from "./readPeople";
import { saveBusiness } from "./saveBusiness";
import { saveEmployee } from "./saveEmployee";
import { saveLogo } from "./saveLogo";

describe("a business", () => {
  it("RF-RS-07: keeps its data, and there can be more than one", async () => {
    const db = await payrollDb();
    const other = { ...business, legalName: "Otro Comercio S.A.", tradeName: null, taxId: "30-00000002-3" };
    await inWrite(db, (write) => saveBusiness(write, { id: "other", seen: null, data: other }));
    expect(await readBusinesses(db)).toEqual([
      { id: "shop", version: 1, hasLogo: false, ...business },
      { id: "other", version: 1, hasLogo: false, ...other },
    ]);
  });

  it("RF-RS-07: changes from the version someone saw; from an older one, no", async () => {
    const db = await payrollDb();
    const change = (seen: number, tradeName: string): Promise<number> =>
      inWrite(db, (write) => saveBusiness(write, { id: "shop", seen, data: { ...business, tradeName } }));
    expect(await change(1, "La Tuerca Feliz")).toBe(2);
    expect(await refusal(change(1, "Otra Tuerca"))).toBe("409 payslip_changed");
    expect(await readBusinesses(db)).toMatchObject([{ version: 2, tradeName: "La Tuerca Feliz" }]);
  });

  it("RF-RS-07: a CUIT is of one business, and what is not there cannot change", async () => {
    const db = await payrollDb();
    const again = inWrite(db, (write) => saveBusiness(write, { id: "other", seen: null, data: business }));
    expect(await refusal(again)).toBe("409 payslip_tax_id_taken");
    const unknown = { ...business, taxId: "30-00000002-3" };
    const nobody = inWrite(db, (write) => saveBusiness(write, { id: "nobody", seen: 1, data: unknown }));
    expect(await refusal(nobody)).toBe("404 payslip_not_found");
  });

  it("RF-RS-07 RNF-30: keeps a logo that is what it says, or none", async () => {
    const db = await payrollDb();
    const keep = (seen: number, logo: Uint8Array | null): Promise<number> =>
      inWrite(db, (write) => saveLogo(write, { id: "shop", seen, logo }));
    expect(await refusal(keep(1, approvedLogo.subarray(0, 90)))).toBe("400 payslip_logo_refused");
    expect(await keep(1, approvedLogo)).toBe(2);
    expect(await readBusinesses(db)).toMatchObject([{ hasLogo: true, version: 2 }]);
    expect(await refusal(keep(1, null))).toBe("409 payslip_changed");
    expect(await keep(2, null)).toBe(3);
    expect(await readBusinesses(db)).toMatchObject([{ hasLogo: false }]);
  });
});

describe("an employee", () => {
  const save = async (
    changes: object,
    { seen = null as number | null, id = "bruno" } = {},
  ): Promise<number> => {
    const db = await payrollDb();
    const other = { ...employee, taxId: "20-00000002-8", ...changes };
    return inWrite(db, (write) =>
      saveEmployee(write, { id, seen, data: other }, { openFrom: null, requireMail }),
    );
  };

  it("RF-RS-09 RF-RS-11: keeps their data and the day they left", async () => {
    const db = await payrollDb();
    const left = { ...employee, leftOn: "2027-01-15" };
    await inWrite(db, (write) =>
      saveEmployee(write, { id: "ana", seen: 1, data: left }, { openFrom: null, requireMail }),
    );
    expect(await readEmployees(db)).toEqual([{ id: "ana", version: 2, ...left }]);
  });

  it.each<[string, object]>([
    ["a CUIL with a wrong digit", { taxId: "20-00000002-9" }],
    ["a CUIL of a company", { taxId: "30-00000001-5" }],
    ["a day that does not exist", { startedOn: "2026-02-30" }],
    ["leaving before starting", { leftOn: "2021-11-30" }],
    ["no name", { name: "  " }],
    ["a name with a hidden character", { name: "Ejemplo\u202E, Ana" }],
    ["a mail that is not one", { email: "empleado" }],
    ["a name of blanks no one sees", { name: "\u3164\u3164" }],
    ["a name of empty Braille", { name: "\u2800" }],
    ["a name of marks piled up", { name: "A\u0336\u0336\u0336na" }],
    ["letters of another alphabet that look like ours", { name: "Ej\u0435mplo, Ana" }],
    ["a drawing", { name: "Ana \u{1F600}" }],
    ["only signs", { name: "-, -" }],
    ["a day of the year one", { startedOn: "0001-01-01" }],
    ["a day of the year 9999", { leftOn: "9999-12-31" }],
    ["something nobody asked for", { cbu: "1" }],
  ])("RF-RS-09 RF-RS-10 RNF-30: refuses %s", async (_, changes) => {
    expect(await refusal(save(changes))).toBe("400 payslip_invalid_value");
  });

  it("RNF-30: a name written with loose accents or odd spaces is kept as everybody writes it", async () => {
    const db = await payrollDb();
    const data = { ...employee, name: " N\u0303andu\u0301,\u00a0 Mari\u0301a  O’Higgins " };
    await inWrite(db, (write) =>
      saveEmployee(write, { id: "ana", seen: 1, data }, { openFrom: null, requireMail }),
    );
    expect(await readEmployees(db)).toMatchObject([{ name: "Ñandú, María O’Higgins" }]);
  });

  it("RF-RS-45: another mail with the other data is refused, never ignored", async () => {
    const db = await payrollDb();
    for (const email of ["otro@ejemplo.com", null]) {
      const saving = { id: "ana", seen: 1, data: { ...employee, email } };
      const moved = inWrite(db, (write) => saveEmployee(write, saving, { openFrom: null, requireMail }));
      expect(await refusal(moved)).toBe("409 payslip_email_apart");
    }
    expect(await readEmployees(db)).toMatchObject([{ version: 1, email: employee.email }]);
  });

  it("RF-RS-09: a CUIL is once in each business, and the business has to be there", async () => {
    expect(await refusal(save({ taxId: employee.taxId }))).toBe("409 payslip_tax_id_taken");
    expect(await refusal(save({ businessId: "nobody" }))).toBe("404 payslip_not_found");
    expect(await refusal(save({}, { seen: 1 }))).toBe("404 payslip_not_found");
    expect(await refusal(save({}, { seen: 7, id: "ana" }))).toBe("409 payslip_changed");
    expect(await save({})).toBe(1);
  });

  it("RF-RS-12 RF-RS-63: what an issued receipt was worked out on does not change (auditor L5)", async () => {
    const db = await payrollDb();
    // Issued up to January.
    const change = (changes: object, seen = 1): Promise<number> =>
      inWrite(db, (write) =>
        saveEmployee(
          write,
          { id: "ana", seen, data: { ...employee, ...changes } },
          { openFrom: "2027-02", requireMail },
        ),
      );
    for (const changes of [{ startedOn: "2021-11-01" }, { leftOn: "2027-01-30" }]) {
      expect(await refusal(change(changes))).toBe("409 payslip_month_issued");
    }
    const other = { ...business, legalName: "Otro Comercio S.A.", taxId: "30-00000002-3" };
    await inWrite(db, (write) => saveBusiness(write, { id: "other", seen: null, data: other }));
    expect(await refusal(change({ businessId: "other" }))).toBe("409 payslip_month_issued");
    expect(await change({ name: "Ejemplo, Ana María", leftOn: "2027-01-31" })).toBe(2);
    expect(await change({ leftOn: null }, 2)).toBe(3);
    // One stored inside an issued month neither moves nor goes away (auditor N3).
    await db.updateTable("payslip_employee").set({ left_on: "2027-01-15" }).execute();
    for (const leftOn of [null, "2027-01-31", "2027-03-01"]) {
      expect(await refusal(change({ leftOn }, 3))).toBe("409 payslip_month_issued");
    }
    expect(await change({ leftOn: "2027-01-15", file: "9" }, 3)).toBe(4);
    // Somebody new has nothing issued.
    const newcomer = { ...employee, taxId: "20-00000002-8", startedOn: "2027-01-10" };
    const add = inWrite(db, (write) =>
      saveEmployee(write, { id: "bruno", seen: null, data: newcomer }, { openFrom: "2027-02", requireMail }),
    );
    expect(await add).toBe(1);
  });

  it("RF-RS-09: with nobody loaded the lists are empty", async () => {
    const db = await payslipTestDb();
    expect([await readBusinesses(db), await readEmployees(db)]).toEqual([[], []]);
  });
});
