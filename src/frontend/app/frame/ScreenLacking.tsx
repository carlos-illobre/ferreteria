// RF-US-22 RF-US-23 RF-US-24 RF-US-28
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { useApart } from "@lib/apart/useApart";
import { LoadFailed } from "@modules/ui-kit/client/ui/index";
import { environment } from "../environment";
import { movedScreen } from "../movedScreen";
import { screens } from "../screens";
import { session } from "../session";
import type { Lacking } from "./frameAlerts";
import { Moved } from "./Moved";
import { useLacking } from "./useLacking";

// S7 UI-1 RF-CF-21: a device that never heard which installation this is lets nobody work until the server says it;
// it asks again by itself when the connection comes back and when the page is in sight again (environment.ts).
const UnknownInstallation = (): JSX.Element => {
  const [isRetrying, setIsRetrying] = useState(false);
  const retry = async (): Promise<void> => {
    setIsRetrying(true);
    await Promise.all([environment.ask(), session.load()]);
    setIsRetrying(false);
  };
  return (
    <LoadFailed
      isRetrying={isRetrying}
      onRetry={() => void retry()}
      text="Este dispositivo necesita conexión una vez para empezar."
    />
  );
};

const loadView = () => import("./LackingView").then((m) => m.LackingView);

// What it lacks; an address of before goes where its part is now.
const Lacks = ({ screenId, lacking }: { screenId: string; lacking: Lacking }): JSX.Element | null => {
  const path = lacking.kind === "screen" ? movedScreen(screenId) : null;
  const View = useApart(loadView, path === null);
  if (path) return <Moved path={path} />;
  return View && <View lacking={lacking} />;
};

export interface ScreenLackingProps {
  screenId: string;
  children: ComponentChildren;
}

// A screen opened from a list asks what its list does.
const entryOf = (screenId: string): string => screens.find(({ id }) => id === screenId)?.parent ?? screenId;

// What the frame shows instead of the screen while a permission is missing: the screen goes, and comes back by
// itself, loading again, once the permission arrives (RF-US-24). The notice names who can give it once the server
// says (RF-US-28). Before the account arrives, nothing: the screen would draw actions the person may not have.
// Without ever knowing the installation, «No se pudo cargar» (S7 UI-1).
export const ScreenLacking = ({ screenId, children }: ScreenLackingProps): JSX.Element | null => {
  const lacking = useLacking(entryOf(screenId));
  if (!session.isSettled) return null;
  if (environment.band.value === null) return <UnknownInstallation />;
  return lacking ? <Lacks screenId={screenId} lacking={lacking} /> : <>{children}</>;
};
