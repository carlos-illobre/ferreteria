// RF-RS-50 RF-RS-52: whether Recibos de sueldo is on the menu. Until then nobody can load a salary, and nothing outside it speaks of them.
import { comingGroups } from "./comingGroups";

export const isPayrollOpen = (): boolean => !comingGroups.has("Recibos de sueldo");
