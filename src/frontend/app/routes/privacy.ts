// RF-US-13: the route of Privacidad, public and without a frame. Its path is in Spanish on purpose: it is the
// address Google shows and people read (https://<domain>/privacidad).
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const PrivacyScreen = lazy(() => import("@features/privacy/PrivacyScreen").then((m) => m.PrivacyScreen));

export const route: ScreenRoute = {
  id: "privacy",
  path: "/privacidad",
  title: "Privacidad",
  Screen: PrivacyScreen,
  isFrameless: true,
};
