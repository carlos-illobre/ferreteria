import type { ComponentChildren, JSX } from "preact";
import { useLocation } from "preact-iso";
import { ToastStack, Tooltips, useViewport } from "@lib/ui/index";
import { findScreen } from "./findScreen";
import { DesktopFrame } from "./frame/DesktopFrame";
import { PhoneFrame } from "./frame/PhoneFrame";
import "./frame/screenTransition.css";

export interface AppFrameProps {
  children: ComponentChildren;
}

// Every route renders inside the frame: side menu on the desktop, bottom bar on the phone (ADR-0009).
export const AppFrame = ({ children }: AppFrameProps): JSX.Element => {
  const { id = "", title = "Ferrebress" } = findScreen(useLocation().path) ?? {};
  const props = { screenId: id, title, children };
  return (
    <>
      {useViewport().isPhone.value ? <PhoneFrame {...props} /> : <DesktopFrame {...props} />}
      <ToastStack />
      <Tooltips />
    </>
  );
};
