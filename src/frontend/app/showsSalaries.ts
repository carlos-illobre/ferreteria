// RF-EM-02 RF-RS-45: the screens where a salary is on sight: Recibos de sueldo, and the ones that say what is paid in salaries. A report from
// one of them takes no picture by itself: whoever reads Sugerencias may not be allowed to see it.
import { payrollSection } from "./payrollSection";
import { screenPlace } from "./screenPlace";

const places = new Set([...payrollSection.tabs.map(({ id }) => id), "expenses", "reports"]);

export const showsSalaries = (path?: string): boolean => places.has(screenPlace(path));
