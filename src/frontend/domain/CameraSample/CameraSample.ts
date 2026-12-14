// What the camera has in front of it. Until the real camera exists (docs/ux/maqueta/fb.js FB.scan,
// FB.takePhoto), the mocks say what it shows, the photo it takes and the barcode it reads.
export interface CameraSample {
  // What the viewfinder shows (SVG markup).
  scene: string;
  photo: string;
  code: string;
}
