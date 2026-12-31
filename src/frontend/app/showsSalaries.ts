// RF-EM-02 RF-RS-45: the screens where a salary is on sight: RRHH, and the ones that say what is paid in salaries. A report from
// one of them takes no picture by itself: whoever reads Sugerencias may not be allowed to see it.
import { canDo } from "@domain/Access/canDo";
import { hrTabs } from "./hrSection";
import { screenPlace } from "./screenPlace";

const places = new Set([...hrTabs.map(({ id }) => id), "expenses", "reports"]);

// Anomalías tells of a receipt only to whoever sees the salaries' anomalies.
const isTellingAnomalies = (place: string): boolean =>
  place === "anomalies" && canDo("payroll.review", "payroll.manage", "payroll.issue");

export const showsSalaries = (path?: string): boolean => {
  const place = screenPlace(path);
  return places.has(place) || isTellingAnomalies(place);
};
