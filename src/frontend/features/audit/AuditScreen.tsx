// P-21 CU-21 RF-AU-18 RF-AU-19 ADR-0050 §9: Actividad: what each person did in the app, the newest first, with
// filters, each entry with who, what, to whom, when, where and why, how long it is kept, and «Revisar el registro». Only with «Actividad».
import type { JSX } from "preact";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { activityActions } from "./activityActions";
import { openActivity } from "./api";
import { AuditContext, type ActivityStore } from "./AuditContext";
import { AuditDesktop } from "./components/AuditDesktop";
import { AuditHeadActions } from "./components/AuditHeadActions";
import { AuditPhone } from "./components/AuditPhone";
import { createActivity } from "./createActivity";

const loadActivity = async (): Promise<ActivityStore> => {
  const page = await openActivity();
  const activity = createActivity(page, page.choices);
  return { ...activity, ...activityActions(activity), notices: page.notices };
};

export const AuditScreen = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const store = useLoaded(loadActivity);
  if (!store) return null;
  return (
    <AuditContext.Provider value={store}>
      <AuditHeadActions />
      {isPhone ? <AuditPhone /> : <AuditDesktop />}
    </AuditContext.Provider>
  );
};
