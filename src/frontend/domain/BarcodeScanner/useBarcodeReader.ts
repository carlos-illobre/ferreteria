// ADR-0035 §1 §2: reads the device camera's frames about every 100 ms and stops at the first code. One too long to be a
// product's (the QR of a leaflet) is not a code: it keeps reading (S5 SRV-1); who reads something else says how long.
import type { RefObject } from "preact";
import { useEffect, useRef } from "preact/hooks";
import type { DetectedBarcode } from "barcode-detector/ponyfill";
import { textLimits } from "@shared/bounds/textLimits";
import { barcodeDetector } from "./barcodeDetector";

const EVERY_MS = 100;

// Without the library (offline before its first download) it keeps trying, and the linked phone still works.
const detect = async (video: HTMLVideoElement): Promise<DetectedBarcode[]> => {
  const detector = await barcodeDetector().catch(() => null);
  return (await detector?.detect(video).catch(() => [])) ?? [];
};

// The code in the frame the video shows now; null while the camera is not playing yet or nothing is read.
const readFrame = async (video: HTMLVideoElement | null, maxLength: number): Promise<string | null> => {
  if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return null;
  const read = await detect(video);
  return read.find(({ rawValue }) => rawValue.length <= maxLength)?.rawValue ?? null;
};

export const useBarcodeReader = (
  video: RefObject<HTMLVideoElement | null>,
  { isOn, maxLength = textLimits.barcode }: { isOn: boolean; maxLength?: number },
  onCode: (code: string) => void,
): void => {
  const latest = useRef(onCode);
  latest.current = onCode;
  useEffect(() => {
    if (!isOn) return undefined;
    let isOver = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // The library loads while Chrome opens the camera.
    void barcodeDetector().catch(() => null);
    const tick = async (): Promise<void> => {
      const code = await readFrame(video.current, maxLength);
      if (isOver) return;
      if (code) latest.current(code);
      else timer = setTimeout(() => void tick(), EVERY_MS);
    };
    void tick();
    return () => {
      isOver = true;
      clearTimeout(timer);
    };
  }, [isOn, video]);
};
