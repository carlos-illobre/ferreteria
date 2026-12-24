// What the frame shows of a screen: itself, or what it lacks (a permission, RF-US-22) or could not load (RF-GE-01).
import type { JSX } from "preact";
import { ScreenLacking, type ScreenLackingProps } from "./ScreenLacking";
import { ScreenLoadFailed } from "./ScreenLoadFailed";

export const ScreenBody = ({ screenId, children }: ScreenLackingProps): JSX.Element => (
  <ScreenLacking screenId={screenId}>
    <ScreenLoadFailed>{children}</ScreenLoadFailed>
  </ScreenLacking>
);
