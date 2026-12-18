// RF-US-07, CU-01: the site's address. Blank until the session is known; then Vender or Ingreso, replacing the
// address so «back» never returns to it.
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLocation } from "preact-iso";
import { session } from "./session";

export const HomeScreen = (): JSX.Element | null => {
  const { route } = useLocation();
  const entry = session.entry;
  useEffect(() => {
    if (entry) route(`${import.meta.env.BASE_URL}${entry}`, true);
  }, [entry]);
  return null;
};
