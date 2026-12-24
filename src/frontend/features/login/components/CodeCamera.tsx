// RF-US-02 ADR-0035 RF-GE-06: the phone's own camera reads the computer's code (a link); or why it does not open.
import type { JSX } from "preact";
import { CameraView, useCameraStream } from "@modules/ui-kit/client/ui/index";
import { CameraBlocked } from "@domain/CameraBlocked/CameraBlocked";
import { useBarcodeReader } from "@domain/BarcodeScanner/useBarcodeReader";

// A link of the computer's: the site's address and the code.
const LINK_MAX = 300;

export interface CodeCameraProps {
  onCode: (code: string) => void;
}

export const CodeCamera = ({ onCode }: CodeCameraProps): JSX.Element => {
  const camera = useCameraStream(true);
  useBarcodeReader(camera.video, { isOn: camera.problem === null, maxLength: LINK_MAX }, onCode);
  if (camera.problem) return <CameraBlocked problem={camera.problem} onRetry={camera.retry} />;
  return (
    <CameraView scene="" live={camera} look="barcode" hint="Apuntá al código de la compu" isDone={false} />
  );
};
