// ADR-0035 §2 §5 RF-GE-06: the device's back camera, on only while it is wanted and the page is visible.
import type { RefObject } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

// What CameraView shows in place of a scene, and the element the frames are taken from.
export interface CameraLive {
  stream: MediaStream | null;
  video: RefObject<HTMLVideoElement | null>;
}

export interface CameraStream extends CameraLive {
  // The browser denied the camera (RF-GE-06).
  isBlocked: boolean;
  // Asks for the camera again, once the user allowed it in Chrome.
  retry: () => void;
}

// Back camera at 1280 × 720 (ADR-0035 §2); a laptop's only camera is used when it has no back one.
const CONSTRAINTS: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
};

const isDenied = (error: unknown): boolean =>
  error instanceof DOMException && (error.name === "NotAllowedError" || error.name === "SecurityError");

const stop = (stream: MediaStream): void => stream.getTracks().forEach((track) => track.stop());

const usePageVisible = (): boolean => {
  const [isVisible, setIsVisible] = useState(document.visibilityState === "visible");
  useEffect(() => {
    const onChange = (): void => setIsVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return isVisible;
};

// Opens the camera; the returned function turns it off (also when it opens after it was no longer wanted).
const open = (
  onOpen: (stream: MediaStream | null) => void,
  onBlocked: (isBlocked: boolean) => void,
): (() => void) => {
  let opened: MediaStream | null = null;
  let isOver = false;
  // Outside HTTPS there is no mediaDevices: that failure, like any other, lands in the rejection.
  Promise.resolve(CONSTRAINTS)
    .then((constraints) => navigator.mediaDevices.getUserMedia(constraints))
    .then(
      (stream) => {
        if (isOver) return stop(stream);
        opened = stream;
        onBlocked(false);
        onOpen(stream);
      },
      (error: unknown) => onBlocked(isDenied(error)),
    );
  return (): void => {
    isOver = true;
    if (opened) stop(opened);
    onOpen(null);
  };
};

// The camera turns off as soon as the window closes, stops wanting it or the screen is hidden (ADR-0035 §2).
export const useCameraStream = (isOn: boolean): CameraStream => {
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isBlocked, setIsBlocked] = useState(false);
  const [tries, setTries] = useState(0);
  const isVisible = usePageVisible();
  useEffect(() => (isOn && isVisible ? open(setStream, setIsBlocked) : undefined), [isOn, isVisible, tries]);
  return { stream, video, isBlocked, retry: () => setTries(tries + 1) };
};
