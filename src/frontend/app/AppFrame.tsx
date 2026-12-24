// Every route renders inside the frame: side menu on the desktop, bottom bar on the phone (ADR-0009);
// the entry (CU-01) goes without it. In the public demo (RF-US-14) and in preproduction (RF-CF-21) every screen carries
// its band.
import type { ComponentChildren, JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLocation } from "preact-iso";
import { screenTitle, ToastStack, Tooltips, useViewport } from "@modules/ui-kit/client/ui/index";
import { LinkedPhoneLayer } from "@domain/LinkedPhone/LinkedPhoneLayer";
import { PhotoForComputer } from "@features/receive/components/PhotoForComputer";
import { findScreen } from "./findScreen";
import { LazyConfirmLayer } from "./frame/LazyConfirmLayer";
import { DesktopFrame } from "./frame/DesktopFrame";
import type { FrameProps } from "./frame/frameProps";
import { PhoneFrame } from "./frame/PhoneFrame";
import { BandStage } from "./frame/BandStage";
import { LazySessionLayer } from "./frame/LazySessionLayer";
import { screens, type ScreenRoute } from "./screens";
import { session } from "./session";

export interface AppFrameProps {
  children: ComponentChildren;
}

// The way back of a screen opened from a list: to that list.
const backOf = (parent: string | undefined): FrameProps["back"] => {
  const list = screens.find((screen) => screen.id === parent);
  return list && { label: list.title, screenId: list.id };
};

// What the frame shows of the current screen: its title (or the one it gives itself), its tab and,
// for a screen opened from a list, the way back to it.
const NONE: Pick<ScreenRoute, "id" | "title" | "parent"> = { id: "", title: "Ferrebress" };

const frameOf = (path: string, children: ComponentChildren): FrameProps => {
  const { id, title, parent } = findScreen(path) ?? NONE;
  return {
    screenId: id,
    tabId: parent ?? id,
    title: screenTitle.value ?? title,
    back: backOf(parent),
    children,
  };
};

// Development only: ?estado= shows the common states (RF-GE-01 to RF-GE-05, RF-US-10) on any screen.
if (import.meta.env.DEV) void import("./frame/devStates").then((m) => m.applyDevStates());

export const AppFrame = ({ children }: AppFrameProps): JSX.Element => {
  const path = useLocation().path;
  const props = frameOf(path, children);
  const frame = useViewport().isPhone.value ? <PhoneFrame {...props} /> : <DesktopFrame {...props} />;
  // RF-US-10: the sign-in goes over a framed screen; the entry is already one. RF-US-06: signed in, the linked
  // phone is known and the phone scans for the computer whenever it asks; CU-13: and takes the delivery note's photo.
  const isPhone = useViewport().isPhone.value;
  const isFrameless = Boolean(findScreen(path)?.isFrameless);
  // RF-US-07: a framed screen needs who is in and what they may do, also right after signing in on this page.
  useEffect(() => {
    if (!isFrameless) session.ensureLoaded();
  }, [isFrameless]);
  const framed = (
    <>
      {frame}
      <LazySessionLayer />
      <LazyConfirmLayer />
      <LinkedPhoneLayer />
      {isPhone && <PhotoForComputer />}
    </>
  );
  return (
    <>
      {isFrameless ? <BandStage>{children}</BandStage> : framed}
      <ToastStack />
      <Tooltips />
    </>
  );
};
