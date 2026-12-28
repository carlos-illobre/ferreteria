// RF-TE-37: what the keyboard draws comes in a file of its own with the first key pressed, whichever it is: it is there by
// the time a list or a letter is asked for, and whoever uses only the mouse never downloads it.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type * as DrawingsFile from "./KeyboardDrawings";

// A file that could not be loaded may be remembered as such by the browser, which then never asks for it again (it depends
// on the browser): with something added to its address it is another file. The address is the one its error gives, and only
// one of this app's own files, those in the folder of this one: an error's text never decides where code comes from (S11
// NEW-21).
const folder = new URL(/* @vite-ignore */ "./", import.meta.url).href;
let tries = 0;
const getAgain = (error: unknown): Promise<typeof DrawingsFile> => {
  const [address] = /https?:\S+/.exec(String(error)) ?? [];
  if (!address || new URL("./", address).href !== folder) throw error;
  tries += 1;
  return import(/* @vite-ignore */ `${address}?try=${tries}`) as Promise<typeof DrawingsFile>;
};

export const LazyDrawings = (props: DrawingsFile.KeyboardDrawingsProps): JSX.Element | null => {
  const [Drawings, setDrawings] = useState<ComponentType<DrawingsFile.KeyboardDrawingsProps> | null>(null);
  useEffect(() => {
    let isLoading = false;
    // If it fails (the connection went for a moment), the next key tries again.
    const load = async (): Promise<void> => {
      if (isLoading) return;
      isLoading = true;
      const loaded = await import("./KeyboardDrawings").catch(getAgain).catch(() => null);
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
