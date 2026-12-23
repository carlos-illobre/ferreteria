// What a simulated camera has in front of it (mocks mode): what it shows, the photo it takes and the code it
// reads. Outside mocks mode there is no sample (null): the device's camera shows and reads (ADR-0035).
import type { CameraProblem } from "@modules/ui-kit/client/ui/index";

export interface CameraSample {
  // What the viewfinder shows (SVG markup).
  scene: string;
  photo: string;
  code: string;
  // RF-GE-06: the camera does not open (the device's camera says why when getUserMedia fails).
  problem?: CameraProblem;
}
