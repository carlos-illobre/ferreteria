// RF-TE-37: the keyboard comes in a file of its own once the first screen is up, so it does not weigh on the first load.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";

export const LazyKeyboard = (): JSX.Element | null => {
  const [Layer, setLayer] = useState<ComponentType | null>(null);
  useEffect(() => {
    const load = (): void => void import("./KeyboardLayer").then((m) => setLayer(() => m.KeyboardLayer));
    const waiting = requestIdleCallback(load);
    return () => cancelIdleCallback(waiting);
  }, []);
  return Layer && <Layer />;
};
