import { useLocation } from "preact-iso";

// Routes live under the folder GitHub Pages serves the build from (ADR-0011).
const SELL = `${import.meta.env.BASE_URL}sell`;

// RF-US-07: once in, the first screen is Vender.
export const useEnterApp = (): ((delay?: number) => void) => {
  const { route } = useLocation();
  return (delay = 0) => {
    setTimeout(() => route(SELL), delay);
  };
};
