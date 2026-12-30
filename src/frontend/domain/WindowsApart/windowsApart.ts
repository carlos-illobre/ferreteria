// ADR-0006: windows that open with a tap come in files of their own, out of the first load; they are fetched once the first
// screen is up, so opening one is immediate, and the service worker keeps them like the rest (ADR-0036).
import { h, type ComponentType, type JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";

interface Closable {
  onClose: () => void;
}

const loads = new Set<() => Promise<unknown>>();

export const windowsApart = {
  of: <File, Props extends Closable>(
    getFile: () => Promise<File>,
    windowIn: (file: File) => ComponentType<Props>,
  ): ((props: Props) => JSX.Element | null) => {
    let loaded: ComponentType<Props> | null = null;
    const load = async (): Promise<ComponentType<Props>> => (loaded ??= windowIn(await getFile()));
    loads.add(load);
    return (props) => {
      const [Window, setWindow] = useState(() => loaded);
      useEffect(() => {
        if (Window) return undefined;
        let isOpen = true;
        const draw = (got: ComponentType<Props>): void => void (isOpen && setWindow(() => got));
        // Neither on the device nor from the site: it says so and closes. The next tap asks again, but a browser may remember that the
        // file failed until the page is loaded again.
        const giveUp = (): void => {
          if (!isOpen) return;
          showToast({ text: "No se pudo abrir. Si hay internet, recargá la página.", icon: "wifi-off" });
          props.onClose();
        };
        load().then(draw, giveUp);
        return () => void (isOpen = false);
      }, []);
      return Window && h(Window, props);
    };
  },
  preload: (): void => loads.forEach((load) => void load().catch(() => undefined)),
};
