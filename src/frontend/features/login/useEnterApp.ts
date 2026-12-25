// CU-01
// RF-US-07: once in, the first screen is Vender, or the one it left to sign in with Google again (RF-US-33).
import { useLocation } from "preact-iso";

// Routes live under the folder GitHub Pages serves the build from (ADR-0011).
const SELL = `${import.meta.env.BASE_URL}sell`;

export const useEnterApp = (): ((delay?: number, path?: string) => void) => {
  const { route } = useLocation();
  return (delay = 0, path = SELL) => {
    setTimeout(() => route(path), delay);
  };
};
