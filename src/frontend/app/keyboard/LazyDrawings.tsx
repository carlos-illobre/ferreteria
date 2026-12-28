// RF-TE-37: what the keyboard draws comes in a file of its own with the first key pressed, whichever it is: it is there by
// the time a list or a letter is asked for, and whoever uses only the mouse never downloads it.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { KeyboardDrawingsProps } from "./KeyboardDrawings";

const get = () => import("./KeyboardDrawings");

export const LazyDrawings = (props: KeyboardDrawingsProps): JSX.Element | null => {
  const [Drawings, setDrawings] = useState<ComponentType<KeyboardDrawingsProps> | null>(null);
  useEffect(() => {
    let isLoading = false;
    // If it fails (the connection went for a moment), the next key tries again. Twice each time: the browser may answer the
    // first with the failure it remembers, without asking for the file.
    const load = async (): Promise<void> => {
      if (isLoading) return;
      isLoading = true;
      const loaded = await get()
        .catch(get)
        .catch(() => null);
      isLoading = false;
      if (!loaded) return;
      removeEventListener("keydown", load, true);
      setDrawings(() => loaded.KeyboardDrawings);
    };
    addEventListener("keydown", load, true);
    return () => removeEventListener("keydown", load, true);
  }, []);
  return Drawings && <Drawings {...props} />;
};
