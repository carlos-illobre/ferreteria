// CU-16 RF-RE-01 RF-RE-02 RF-RE-04 RF-RE-05
import type { JSX } from "preact";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { getReportsData } from "./api";
import { ReportsDesktop } from "./components/ReportsDesktop";
import { ReportsPhone } from "./components/ReportsPhone";
import { StatDrawer } from "./components/StatDrawer";
import { createReports, type Reports } from "./createReports";
import { ReportsContext } from "./ReportsContext";

const loadReports = async (): Promise<Reports> => createReports(await getReportsData());

// Reportes: how the business goes in the period chosen, and the detail of each number.
export const ReportsScreen = (): JSX.Element | null => {
  const reports = useLoaded(loadReports, [], { isBeforePaint: true });
  const isPhone = useViewport().isPhone.value;
  if (!reports) return null;
  return (
    <ReportsContext.Provider value={reports}>
      {isPhone ? <ReportsPhone /> : <ReportsDesktop />}
      <StatDrawer />
    </ReportsContext.Provider>
  );
};
