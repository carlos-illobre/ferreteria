// ADR-0009, ADR-0055 §2: the app's frame, made from what the host gives: a side menu on the computer, a bottom bar on
// the phone. Made once, outside any render.
import type { ComponentChildren, ComponentType } from "preact";
import { useViewport } from "../ui/index";
import { DesktopFrame } from "./DesktopFrame";
import type { FrameProps } from "./frameProps";
import { framePartsOf } from "./framePartsOf";
import { frameViewOf } from "./frameViewOf";
import { PhoneFrame } from "./PhoneFrame";
import type { FrameSetup } from "./types";

export interface CreatedFrameProps {
  // The path of the address, with the folder the build is served from.
  path: string;
  children: ComponentChildren;
}

export const createFrame = <T extends object>(setup: FrameSetup<T>): ComponentType<CreatedFrameProps> => {
  const parts = framePartsOf(setup);
  return ({ path, children }) => {
    const props: FrameProps = { ...frameViewOf(setup, path), parts, children };
    return useViewport().isPhone.value ? <PhoneFrame {...props} /> : <DesktopFrame {...props} />;
  };
};
