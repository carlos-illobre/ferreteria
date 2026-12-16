// What the camera has in front of it. Until the real camera exists, the mocks say what it shows, the photo it
// takes and the barcode it reads.
export interface CameraSample {
  // What the viewfinder shows (SVG markup).
  scene: string;
  photo: string;
  code: string;
  // RF-GE-06: Chrome has the camera blocked (the real camera says so when getUserMedia is denied).
  isBlocked?: boolean;
}
