// RF-RS-04 RF-RS-64: what the agreement pays for some tasks (CCT 130/75 arts. 23, 30 and 36). Nobody can tell from the category, so
// it is asked: without an answer the month has no lines, and with a yes there is a line for it.
import type { CountingChoices } from "./commerceChoices";
import { scaleMonths, scaleSource, type Category } from "./commerceScale";
import type { Concept, Values } from "./monthTypes";

// Null while nobody has answered.
export interface SpecialTasks {
  // Has the duty of collecting money from customers, not now and then: every cashier does.
  collectsMoney: boolean | null;
  // Also dresses the shop windows, without being a window dresser.
  dressesWindows: boolean | null;
  // Drives or helps the driver on long distances.
  drivesFar: boolean | null;
}

const questionLine = (id: keyof SpecialTasks): Concept => ({
  ...{ id, kind: "taxable", name: "Sin responder", base: [] },
  // No value has this name, so it is what is missing.
  form: { type: "flat", value: id },
});

const lines: Record<keyof SpecialTasks, Concept[]> = {
  // By law and agreement it pays nothing: it makes up for the cash someone has to put back. Paid by quarter, so its amount
  // is written each month, zero included.
  collectsMoney: [
    {
      ...{ id: "cashShortage", kind: "nonTaxable", name: "Faltante de caja, art. 30 del convenio", base: [] },
      ...{ form: { type: "flat", value: "cashShortage" }, isOutsideDues: true, isAboveScale: true },
    },
  ],
  dressesWindows: [
    {
      ...{ id: "windows", kind: "taxable", name: "Armado de vidriera, art. 23 del convenio", base: [] },
      form: { type: "monthly", value: "windows" },
    },
  ],
  // By the kilometre: its amount is written each month.
  drivesFar: [
    {
      ...{ id: "driving", kind: "taxable", name: "Kilometraje, art. 36 del convenio", base: [] },
      ...{ form: { type: "flat", value: "driving" }, isAboveScale: true },
    },
    {
      ...{
        id: "drivingAttendance",
        kind: "taxable",
        name: "Asistencia sobre kilometraje",
        base: ["driving"],
      },
      ...{ form: { type: "part", whole: 12 }, absencesAllowed: 1, isAboveScale: true },
    },
  ],
};

const cashAttendance: Concept = {
  ...{ id: "cashAttendance", kind: "nonTaxable", name: "Presentismo - Faltante de caja" },
  ...{ base: ["cashShortage"], form: { type: "part", whole: 12 }, absencesAllowed: 1 },
  ...{ isOutsideDues: true, isAboveScale: true },
};

const isCashier = ({ id }: Category): boolean => id.startsWith("cashier");

export const taskConcepts = (
  category: Category,
  tasks: SpecialTasks,
  choices: CountingChoices,
): Concept[] => {
  const answered: SpecialTasks = { ...tasks, collectsMoney: isCashier(category) || tasks.collectsMoney };
  const cash = answered.collectsMoney && choices.attendanceCountsCash ? [cashAttendance] : [];
  const asked = (["dressesWindows", "drivesFar", "collectsMoney"] as const).flatMap((id) => {
    if (answered[id] === null) return [questionLine(id)];
    return answered[id] ? lines[id] : [];
  });
  return [...asked, ...cash];
};

// The circular's table of art. 23, December 2026 to May 2027.
const windowsInDecember = 5_067_440;
export const taskValues: Values = {
  windows: scaleMonths.map((month, step) => ({
    ...{ from: month, until: month, value: windowsInDecember + step * 76_600, source: scaleSource },
  })),
};
