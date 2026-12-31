// RF-GE-19 RF-GE-06 ADR-0035: the phone's window that takes a photo for the computer. The shutter sends it; it is checked on the computer.
import type { JSX } from "preact";
import { CameraView, grabFrame, Overlay, ShutterRow } from "@modules/ui-kit/client/ui/index";
import { CameraBlocked } from "../CameraBlocked/CameraBlocked";
import { useCamera } from "../CameraSample/useCamera";

export interface PhoneCameraProps {
  title: string;
  // The product's name; "" for a document.
  subtitle: string;
  hint: string;
  // Next to the shutter: what document is being photographed; "" for a product.
  name: string;
  onPhoto: (photo: Blob) => void;
  onClose: () => void;
}

// The live camera framing it, and the shutter: its frame is the photo.
const Viewfinder = ({ hint, name, onPhoto }: PhoneCameraProps): JSX.Element => {
  const camera = useCamera(null, true);
  if (camera.problem) return <CameraBlocked problem={camera.problem} onRetry={camera.retry} />;
  const shoot = (): void => {
    const live = camera.video.current;
    if (live?.videoWidth) void grabFrame(live).then(onPhoto);
  };
  return (
    <>
      <CameraView scene="" live={camera} look="photo" hint={hint} isDone={false} />
      <ShutterRow name={name} onShoot={shoot} />
    </>
  );
};

export const PhoneCamera = (props: PhoneCameraProps): JSX.Element => (
  <Overlay
    title={props.title}
    {...(props.subtitle && { subtitle: props.subtitle })}
    icon="camera"
    onClose={props.onClose}
  >
    <Viewfinder {...props} />
  </Overlay>
);
