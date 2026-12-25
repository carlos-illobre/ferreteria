// RF-US-02: the link of the computer's QR, opened by any camera: on this page as it loads, or on one already open. It
// leaves the address at once, and waits until the person sees the page.
import { useEffect } from "preact/hooks";
import { computerLink } from "../computerLink";
import { whenSeen } from "../whenSeen";

export const useLinkedCode = (open: (code: string) => void): void =>
  useEffect(() => {
    let stop = (): void => undefined;
    const take = (): void => {
      const code = computerLink.take();
      if (!code) return;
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
