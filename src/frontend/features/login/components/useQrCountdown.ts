import { useEffect, useState } from "preact/hooks";
import { qrModules } from "./qrModules";

// lineamientos «Ingreso en la computadora» [OK]: the code changes every 60 seconds (in the mockup it
// starts at 0:44) and the countdown stops while the phone is reading it.
const QR_EVERY = 60;
const FIRST_LEFT = 44;
const FADE_MS = 280;

export interface QrCountdown {
  left: number;
  // What is left of the code's time, from 1 to 0 (the ring).
  share: number;
  modules: string;
  isRenewing: boolean;
}

const useTicks = (isPaused: boolean): { left: number; renewals: number } => {
  const [state, setState] = useState({ left: FIRST_LEFT, renewals: 0 });
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(
      () =>
        setState(({ left, renewals }) =>
          left > 1 ? { left: left - 1, renewals } : { left: QR_EVERY, renewals: renewals + 1 },
        ),
      1000,
    );
    return () => clearInterval(timer);
  }, [isPaused]);
  return state;
};

// The seconds left and the code; on renewal the old code fades out and the new one in.
export const useQrCountdown = (isPaused: boolean): QrCountdown => {
  const { left, renewals } = useTicks(isPaused);
  const [modules, setModules] = useState(qrModules.first);
  const [isRenewing, setIsRenewing] = useState(false);
  useEffect(() => {
    if (!renewals) return;
    setIsRenewing(true);
    const timer = setTimeout(() => {
      setModules(qrModules.renew());
      setIsRenewing(false);
    }, FADE_MS);
    return () => clearTimeout(timer);
  }, [renewals]);
  return { left, share: left / QR_EVERY, modules, isRenewing };
};
