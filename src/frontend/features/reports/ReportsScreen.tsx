// CU-16 RF-RE-01 RF-RE-02 RF-RE-04 RF-RE-05
import type { JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import { useViewport } from "@lib/ui/index";
import { getReportsData } from "./api";
import { ReportsDesktop } from "./components/ReportsDesktop";
import { ReportsPhone } from "./components/ReportsPhone";
import { StatDrawer } from "./components/StatDrawer";
import { createReports, type Reports } from "./createReports";
import { ReportsContext } from "./ReportsContext";

// Reportes: how the business goes in the period chosen, and the detail of each number.
export const ReportsScreen = (): JSX.Element | null => {
  const [reports, setReports] = useState<Reports | null>(null);
  const isPhone = useViewport().isPhone.value;
  useLayoutEffect(() => {
    void getReportsData().then((data) => setReports(createReports(data)));
  }, []);
  if (!reports) return null;
  return (
    <ReportsContext.Provider value={reports}>
      {isPhone ? <ReportsPhone /> : <ReportsDesktop />}
      <StatDrawer />
    </ReportsContext.Provider>
  );
};
