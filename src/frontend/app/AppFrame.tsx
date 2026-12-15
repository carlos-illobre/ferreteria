import type { ComponentChildren, JSX } from "preact";
import { useLocation } from "preact-iso";
import { screenTitle, ToastStack, Tooltips, useViewport } from "@lib/ui/index";
import { findScreen } from "./findScreen";
import { DesktopFrame } from "./frame/DesktopFrame";
import type { FrameProps } from "./frame/frameProps";
import { PhoneFrame } from "./frame/PhoneFrame";
import { screens, type ScreenRoute } from "./screens";
import "./frame/screenTransition.css";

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

// Every route renders inside the frame: side menu on the desktop, bottom bar on the phone (ADR-0009);
// the entry (CU-01) goes without it.
export const AppFrame = ({ children }: AppFrameProps): JSX.Element => {
  const path = useLocation().path;
  const props = frameOf(path, children);
  const frame = useViewport().isPhone.value ? <PhoneFrame {...props} /> : <DesktopFrame {...props} />;
  return (
    <>
      {findScreen(path)?.isFrameless ? children : frame}
      <ToastStack />
      <Tooltips />
    </>
  );
};
