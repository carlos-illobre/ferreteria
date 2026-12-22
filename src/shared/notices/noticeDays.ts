// Avisos por permiso (ADR-0047 §9, ADR-0056 §2): how many days a notice shows, a setting of Administración (stored in
// param, in ten-thousandths of a day like every parameter) with the module's initial value and bounds; the value in
// use is clampNoticeDays of the stored one.
import { noticeDayBounds } from "@modules/notices/shared/noticeDayBounds";

export const noticeDays = { id: "noticeDays", ...noticeDayBounds } as const;
