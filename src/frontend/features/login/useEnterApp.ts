// CU-01
// RF-US-07: once in, the first screen is Vender, or the one it left to sign in with Google again (RF-US-33).
import { useLocation } from "preact-iso";
import { leftSession } from "./leftSession";
import { openFresh } from "./openFresh";

// Routes live under the folder GitHub Pages serves the build from (ADR-0011).
const SELL = `${import.meta.env.BASE_URL}sell`;

export const useEnterApp = (): ((delay?: number, path?: string) => void) => {
  const { route } = useLocation();
  return (delay = 0, path = SELL) => {
    // S11 NEW-22: a page open since before the person signed in loads again.
    const open = (): void =>
      leftSession.hasComeBackHere() ? void openFresh(path, { open: route, isSigningIn: true }) : route(path);
    setTimeout(open, delay);
  };
};
