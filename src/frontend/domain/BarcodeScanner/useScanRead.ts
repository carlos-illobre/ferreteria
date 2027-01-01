// CU-06 RF-VE-01 RF-US-06 RF-GE-06 ADR-0035
import type { RefObject } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { CameraSample } from "../CameraSample/CameraSample";
import { usePhoneRead } from "../LinkedPhone/usePhoneRead";
import { isOwnCamera } from "./isOwnCamera";
import type { ScanVia } from "./scanVia";
import { useBarcodeReader } from "./useBarcodeReader";

// How long the simulated camera takes to read.
const READ_MS: Record<ScanVia, number> = { own: 1500, computer: 2600, phone: 2400, connect: 0, ask: 0 };
// The read code stays in sight a moment before the window moves on.
const SHOWN_MS = 450;

export interface ScanReadOf {
  via: ScanVia;
  // The simulated camera (mocks mode); null: the device's camera reads (ADR-0035).
  sample: CameraSample | null;
  video: RefObject<HTMLVideoElement | null>;
  // This device's camera does not open: it reads nothing (RF-GE-06); the linked phone still does.
  isBlocked: boolean;
  onRead: (code: string) => void;
}

// The simulated camera (the linked phone's too) reads the sample's code after a while.
const useSimulatedRead = ({ via, sample, isBlocked }: ScanReadOf, onCode: (code: string) => void): void => {
  const isReading = isOwnCamera(via) ? !isBlocked : via === "phone";
  const code = sample && isReading ? sample.code : null;
  useEffect(() => {
    if (code === null) return undefined;
    const read = setTimeout(() => onCode(code), READ_MS[via]);
    return () => clearTimeout(read);
  }, [via, code]);
};

// Reads a code with the chosen camera; switching cameras starts over. Returns whether it was read.
export const useScanRead = (of: ScanReadOf): boolean => {
  const [code, setCode] = useState<string | null>(null);
  const latest = useRef(of.onRead);
  latest.current = of.onRead;
  useSimulatedRead(of, setCode);
  const isReal = !of.sample && code === null;
  useBarcodeReader(of.video, { isOn: isReal && isOwnCamera(of.via) && !of.isBlocked }, setCode);
  usePhoneRead(isReal && of.via === "phone", setCode);
  useEffect(() => {
    if (code === null) return undefined;
    const done = setTimeout(() => latest.current(code), SHOWN_MS);
    return () => clearTimeout(done);
  }, [code]);
  return code !== null;
};
