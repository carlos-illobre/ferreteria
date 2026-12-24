// The screen of a URL path, among the app's.
import { findFrameScreen } from "@modules/ui-kit/client/frame/findFrameScreen";
import { screens, type ScreenRoute } from "./screens";

export const findScreen = (path: string): ScreenRoute | undefined => findFrameScreen(screens, path);
