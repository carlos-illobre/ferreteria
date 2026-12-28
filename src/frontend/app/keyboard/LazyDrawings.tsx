// RF-TE-37: what the keyboard draws comes in a file of its own with the first key pressed, whichever it is: it is there by
// the time a list or a letter is asked for, and whoever uses only the mouse never downloads it.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { KeyboardDrawingsProps } from "./KeyboardDrawings";

export const LazyDrawings = (props: KeyboardDrawingsProps): JSX.Element | null => {
  const [Drawings, setDrawings] = useState<ComponentType<KeyboardDrawingsProps> | null>(null);
  useEffect(() => {
    const load = (): void =>
      void import("./KeyboardDrawings").then((m) => setDrawings(() => m.KeyboardDrawings));
    addEventListener("keydown", load, { once: true, capture: true });
    return () => removeEventListener("keydown", load, true);
  }, []);
  return Drawings && <Drawings {...props} />;
};
