// RF-RS-67 RF-RS-69 ADR-0063: the phones of an employee: how many, whose, and what takes them off.
import { describe, expect, it, vi } from "vitest";
import { addPhone, type PhoneKey } from "./addPhone";
import { deleteEmployee } from "./deleteEmployee";
import { employee, inWrite, payrollDb, refusal, requireMail } from "./payrollFixtures";
import { readPhones } from "./readPhones";
import { removePhone } from "./removePhone";
import { saveEmployee } from "./saveEmployee";

vi.setConfig({ testTimeout: 30_000 });

const key = (id: string): PhoneKey => ({ id, public_key: "llave", counter: 0, transports: "[]" });

describe("a phone", () => {
  it("RF-RS-67: an employee has up to as many as the host says, each with a key of its own, and any can be taken off", async () => {
    const db = await payrollDb();
    const add = (id: string, employeeId = "ana"): Promise<void> =>
      inWrite(db, (write) => addPhone(write, employeeId, { key: key(id), most: 2 }));
    await add("uno");
    expect(await refusal(add("uno"))).toBe("409 payslip_changed");
    expect(await refusal(add("dos", "nadie"))).toBe("404 payslip_not_found");
    await add("dos");
    expect(await refusal(add("tres"))).toBe("409 payslip_too_many_phones");
    expect(await readPhones(db, "ana")).toEqual([
      { id: "dos", linkedAt: "2026-12-28T12:00:00.000Z" },
      { id: "uno", linkedAt: "2026-12-28T12:00:00.000Z" },
    ]);
    const remove = (id: string, employeeId = "ana"): Promise<void> =>
      inWrite(db, (write) => removePhone(write, { id, employeeId }));
    expect(await refusal(remove("uno", "otra"))).toBe("404 payslip_not_found");
    await remove("uno");
    expect(await readPhones(db, "ana")).toHaveLength(1);
  });

  it("RF-RS-69: stays when they leave; another CUIL or deleting them takes it off", async () => {
    const db = await payrollDb();
    const save = (seen: number, changes: object): Promise<number> =>
      inWrite(db, (write) =>
        saveEmployee(
          write,
          { id: "ana", seen, data: { ...employee, ...changes } },
          { openFrom: null, requireMail },
        ),
      );
    await inWrite(db, (write) => addPhone(write, "ana", { key: key("uno"), most: 2 }));
    await save(1, { leftOn: "2027-01-31" });
    expect(await readPhones(db, "ana")).toHaveLength(1);
    await save(2, { taxId: "20-00000002-8" });
    expect(await readPhones(db, "ana")).toHaveLength(0);
    await inWrite(db, (write) => addPhone(write, "ana", { key: key("dos"), most: 2 }));
    await inWrite(db, (write) => deleteEmployee(write, { id: "ana", seen: 3 }));
    expect(await readPhones(db, "ana")).toHaveLength(0);
  });
});
