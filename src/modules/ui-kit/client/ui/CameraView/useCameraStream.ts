// ADR-0035 §2 §5 RF-GE-06: the device's back camera, on only while it is wanted and the page is visible.
import type { RefObject } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

// What CameraView shows in place of a scene, and the element the frames are taken from.
export interface CameraLive {
  stream: MediaStream | null;
  video: RefObject<HTMLVideoElement | null>;
}

// Why the camera does not open (RF-GE-06): the browser denies it, there is none, or another app holds it.
export type CameraProblem = "blocked" | "missing" | "busy";

export interface CameraStream extends CameraLive {
  problem: CameraProblem | null;
  // Asks for the camera again, once the user fixed the problem.
  retry: () => void;
}

// Back camera at 1280 × 720 (ADR-0035 §2); a laptop's only camera is used when it has no back one.
const CONSTRAINTS: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
};

// getUserMedia's errors by name; any other failure leaves the viewfinder dark.
const PROBLEMS: Record<string, CameraProblem> = {
  NotAllowedError: "blocked",
  SecurityError: "blocked",
  NotFoundError: "missing",
  OverconstrainedError: "missing",
  NotReadableError: "busy",
  AbortError: "busy",
};

const problemOf = (error: unknown): CameraProblem | null =>
  PROBLEMS[(error as { name?: string } | null)?.name ?? ""] ?? null;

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
  onProblem: (problem: CameraProblem | null) => void,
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
        onProblem(null);
        onOpen(stream);
      },
      (error: unknown) => onProblem(problemOf(error)),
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
  const [problem, setProblem] = useState<CameraProblem | null>(null);
  const [tries, setTries] = useState(0);
  const isVisible = usePageVisible();
  useEffect(() => (isOn && isVisible ? open(setStream, setProblem) : undefined), [isOn, isVisible, tries]);
  return { stream, video, problem, retry: () => setTries(tries + 1) };
};
