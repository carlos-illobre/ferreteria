// What a simulated camera has in front of it (mocks mode): what it shows, the photo it takes and the code it
// reads. Outside mocks mode there is no sample (null): the device's camera shows and reads (ADR-0035).
export interface CameraSample {
  // What the viewfinder shows (SVG markup).
  scene: string;
  photo: string;
  code: string;
  // RF-GE-06: Chrome has the camera blocked (the device's camera says so when getUserMedia is denied).
  isBlocked?: boolean;
}
