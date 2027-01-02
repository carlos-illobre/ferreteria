// Every route renders inside the frame: side menu on the desktop, bottom bar on the phone (ADR-0009);
// the entry (CU-01) goes without it. In the public demo (RF-US-14) and in preproduction (RF-CF-21) every screen carries
// its band.
import type { ComponentChildren, JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLocation } from "preact-iso";
import { createFrame } from "@modules/ui-kit/client/frame/createFrame";
import { ToastStack, Tooltips, useViewport } from "@modules/ui-kit/client/ui/index";
import { LinkedPhoneLayer } from "@domain/LinkedPhone/LinkedPhoneLayer";
import { findScreen } from "./findScreen";
import { frameAlerts } from "./frame/frameAlerts";
import { LazyConfirmLayer } from "./frame/LazyConfirmLayer";
import { BandStage } from "./frame/BandStage";
import { LazyComputerScan } from "./frame/LazyComputerScan";
import { LazySessionLayer } from "./frame/LazySessionLayer";
import { LazySheetNotices } from "./frame/LazySheetNotices";
import { LeaveQuestion } from "./frame/LeaveQuestion";
import { ReportLayer } from "./frame/ReportLayer";
import { UnsavedLayer } from "./frame/UnsavedLayer";
import { LazyKeyboard } from "./keyboard/LazyKeyboard";
import { frameSetup } from "./frameSetup";
import { session } from "./session";

export interface AppFrameProps {
  children: ComponentChildren;
}

const Frame = createFrame(frameSetup);

// Development only: ?estado= shows the common states (RF-GE-01 to RF-GE-05, RF-US-10) on any screen.
if (import.meta.env.DEV) void import("./frame/devStates").then((m) => m.applyDevStates());

export const AppFrame = ({ children }: AppFrameProps): JSX.Element => {
  const path = useLocation().path;
  // RF-US-10: the sign-in goes over a framed screen; the entry is already one. RF-US-06: signed in, the linked
  // phone is known and the phone scans and takes photos (RF-GE-19) for the computer whenever it asks.
  const isPhone = useViewport().isPhone.value;
  const screen = findScreen(path);
  const isFrameless = Boolean(screen?.isFrameless);
  // RF-US-07: a framed screen needs who is in and what they may do, also right after signing in on this page.
  useEffect(() => {
    frameAlerts.isFrameless.value = isFrameless;
    if (!isFrameless) session.ensureLoaded();
    // RF-CF-33: apart, since it almost never shows.
    if (!isFrameless) void import("./recovering").then((m) => m.watchRecovering(document));
  }, [isFrameless]);
  const framed = (
    <>
      <Frame path={path}>{children}</Frame>
      <ReportLayer />
      <LazySessionLayer />
      <LazyConfirmLayer />
      <UnsavedLayer />
      <LeaveQuestion />
      <LinkedPhoneLayer />
      <LazySheetNotices />
      {isPhone ? <LazyComputerScan /> : <LazyKeyboard />}
    </>
  );
  return (
    <>
      {isFrameless ? <BandStage isEntry={screen?.id === "login"}>{children}</BandStage> : framed}
      <ToastStack undoShortcut="app.undo" />
      <Tooltips />
    </>
  );
};
