// RF-RS-09 RF-RS-57 RF-RS-59 to RF-RS-62: what the screens show of an employee, a business and the scale, and changing a mail.
import { describe, expect, it } from "vitest";
import { approvedLogo } from "./payslipFixtures";
import { confirm, employee, inWrite, payrollDb, refusal, requireMail } from "./payrollFixtures";
import { changeEmail } from "./changeEmail";
import { ordinaryMonth } from "./ordinaryMonth";
import { readBusinesses, readEmployees } from "./readPeople";
import { readLogo } from "./readLogo";
import { readScale } from "./readScale";
import { readSettings } from "./readSettings";
import { saveEmployee } from "./saveEmployee";
import { saveLogo } from "./saveLogo";
import { agreementId } from "../shared/agreementId";
import { workedExtra } from "./workedExtra";

describe("what the accountant reads", () => {
  it("RF-RS-60 RF-RS-62: each datum of an owner, with its state, since when, its source and its version", async () => {
    const db = await payrollDb();
    await confirm(db, ["category", "salesC"], { from: "2027-01" });
    const december = await readSettings(db, "ana", "2026-12");
    expect(december.map(({ setting }) => setting)).toEqual([
      ...["category", "seniorityFrom", "hours", "agreedPay", "agreedKind", "dues"],
      ...["collectsMoney", "dressesWindows", "drivesFar", "healthInsurer"],
    ]);
    // Written for January: December still has the proposal, and the version to write over is the last one.
    expect(december[0]).toMatchObject({
      setting: "category",
      state: "proposed",
      content: "salesB",
      version: 1,
    });
    const [january] = await readSettings(db, "ana", "2027-01");
    expect(january).toMatchObject({ state: "confirmed", content: "salesC", from: "2027-01", version: 1 });
    expect(december[1]).toMatchObject({ content: "2021-12-01", version: null });
  });

  it("RF-RS-60: a business has its own, the agreement its two, and nobody has none", async () => {
    const db = await payrollDb();
    expect(await readSettings(db, "shop", "2026-12")).toHaveLength(27);
    expect(await readSettings(db, agreementId, "2026-12")).toHaveLength(2);
    expect(await refusal(readSettings(db, "nobody", "2026-12"))).toBe("404 payslip_not_found");
  });

  it("RF-RS-21 RF-RS-22: the scale of a month: proposed, then confirmed by someone, then missing", async () => {
    const db = await payrollDb();
    expect(await readScale(db, "2026-12")).toMatchObject({ state: "proposed", version: null, savedAt: null });
    const settled = await payrollDb({ isSettled: true });
    expect(await readScale(settled, "2026-12")).toMatchObject({
      ...{ state: "confirmed", version: 1, savedAt: "2026-12-28T12:00:00.000Z" },
      scale: { name: "Acuerdo del 27/10/2026" },
    });
    expect(await readScale(settled, "2027-06")).toMatchObject({ state: "missing", version: 1, scale: null });
  });

  it("RF-RS-57 RF-RS-59: a month without news: in hand, gross and what it costs, and the scale's own", async () => {
    const db = await payrollDb({ isSettled: true });
    await confirm(db, ["agreedPay", { as: "net", cents: 190_000_000 }], { seen: 1 });
    await confirm(db, ["agreedKind", { kind: "onAccount" }]);
    const month = await ordinaryMonth(db, "ana", "2026-12");
    expect(month).toMatchObject({ net: 190_000_000, leastNet: 131_903_164, isBelowScale: false });
    expect(Number(month?.extra)).toBeGreaterThan(0);
    expect(Number(month?.cost)).toBeGreaterThan(Number(month?.gross));
  });

  it("RF-RS-04: with something missing there is no amount to show", async () => {
    expect(await ordinaryMonth(await payrollDb(), "ana", "2026-12")).toBeNull();
    const settled = await payrollDb({ isSettled: true });
    const plain = await ordinaryMonth(settled, "ana", "2026-12");
    expect(plain).toMatchObject({ net: 131_903_164, leastNet: 131_903_164, extra: 0 });
  });

  it("RF-RS-57: what a voluntary extra would be from a month on, or what is missing to know it", async () => {
    const db = await payrollDb({ isSettled: true });
    await confirm(db, ["agreedPay", { as: "gross", cents: 300_000_000 }], { seen: 1 });
    const { extra, lacking } = await workedExtra(db, { employeeId: "ana", from: "2026-12" });
    expect([Number(extra) > 0, lacking]).toEqual([true, []]);
    await db.deleteFrom("payslip_setting").where("setting", "=", "category").execute();
    expect(await workedExtra(db, { employeeId: "ana", from: "2026-12" })).toMatchObject({
      lacking: ["category"],
    });
  });

  it("RF-RS-07: gives back the logo, or none", async () => {
    const db = await payrollDb();
    expect(await readLogo(db, "shop")).toBeNull();
    await inWrite(db, (write) => saveLogo(write, { id: "shop", seen: 1, logo: approvedLogo }));
    expect(Buffer.from((await readLogo(db, "shop")) as Uint8Array).equals(approvedLogo)).toBe(true);
    expect(await readLogo(db, "nobody")).toBeNull();
    expect(await readBusinesses(db)).toMatchObject([{ hasLogo: true }]);
  });
});

describe("an employee's mail", () => {
  it("RF-RS-45: is changed on its own; changing the other data leaves it as it was", async () => {
    const db = await payrollDb();
    const mail = (email: string | null, seen: number): Promise<number> =>
      inWrite(db, (write) => changeEmail(write, { id: "ana", seen, email }));
    expect(await mail("empleado9@ejemplo.com", 1)).toBe(2);
    const data = { ...employee, name: "Ejemplo, Ana María", email: "empleado9@ejemplo.com" };
    await inWrite(db, (write) =>
      saveEmployee(write, { id: "ana", seen: 2, data }, { openFrom: null, requireMail }),
    );
    expect(await readEmployees(db)).toMatchObject([
      { name: "Ejemplo, Ana María", email: "empleado9@ejemplo.com", version: 3 },
    ]);
    expect(await refusal(mail(null, 2))).toBe("409 payslip_changed");
    expect(await refusal(mail("empleado", 3))).toBe("400 payslip_invalid_value");
    expect(await mail(null, 3)).toBe(4);
  });
});
