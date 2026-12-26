// RF-US-02: the link of the computer's QR, opened by any camera: on this page as it loads, or on one already open. It
// leaves the address at once, and waits until the person sees the page. The code is kept until its sheet closes (the
// answer): the app may draw Ingreso again meanwhile, when it hears who is in or which installation this is, and it goes on.
import { useEffect } from "preact/hooks";
import { computerLink } from "../computerLink";
import { whenSeen } from "../whenSeen";

let kept: string | null = null;
const forget = (): void => void (kept = null);

export const useLinkedCode = (open: (code: string) => void): (() => void) => {
  useEffect(() => {
    let stop = (): void => undefined;
    const take = (): void => {
      const code = computerLink.take() ?? kept;
      if (!code) return;
      kept = code;
      stop();
      stop = whenSeen(document, () => open(code));
    };
    take();
    addEventListener("hashchange", take);
    return () => {
      stop();
      removeEventListener("hashchange", take);
    };
  }, []);
  return forget;
};
