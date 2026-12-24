// ADR-0035 RF-GE-06: what a camera window shows: the simulated camera of a sample (mocks mode) or, without
// one, the device's camera, on while `isOn`.
import { useCameraStream, type CameraStream } from "@modules/ui-kit/client/ui/index";
import type { CameraSample } from "./CameraSample";

export interface Camera extends CameraStream {
  // The simulated camera's drawing ("" for the device's camera).
  scene: string;
  isLive: boolean;
}

export const useCamera = (sample: CameraSample | null, isOn: boolean): Camera => {
  const device = useCameraStream(sample === null && isOn);
  if (!sample) return { ...device, scene: "", isLive: true };
  return { ...device, scene: sample.scene, isLive: false, problem: sample.problem ?? null };
};
