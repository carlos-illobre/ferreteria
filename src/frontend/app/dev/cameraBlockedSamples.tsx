// RF-GE-06: the camera's window when the camera does not open: blocked by Chrome, missing or busy.
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, type CameraProblem } from "@modules/ui-kit/client/ui/index";
import { CameraBlocked } from "@domain/CameraBlocked/CameraBlocked";
import { ScanDialog } from "@domain/BarcodeScanner/ScanDialog";
import { PhotoWindow } from "@domain/PhotoWindow/PhotoWindow";
import { products } from "@domain/mocks/products";
import { simulatedCamera } from "@domain/CameraSample/mocks/simulatedCamera";
import type { Product } from "@shared/sell/types";

const noop = (): void => undefined;
const product = (id: string): Product => products.find((each) => each.id === id) as Product;

// The panel alone, as in any camera window.
export const CameraBlockedSample = (): JSX.Element => <CameraBlocked />;
// RF-VE-19: the microphone, in the same way.
export const MicBlockedSample = (): JSX.Element => <CameraBlocked device="mic" />;
export const CameraMissingSample = (): JSX.Element => <CameraBlocked problem="missing" />;
export const CameraBusySample = (): JSX.Element => <CameraBlocked problem="busy" />;

// A window opens with its button, so the gallery's index is not covered.
const Opener = ({
  label,
  children,
}: {
  label: string;
  children: (onClose: () => void) => ComponentChildren;
}): JSX.Element => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setIsOpen(true)}>{label}</Button>
      {isOpen && children(() => setIsOpen(false))}
    </>
  );
};

// Escanear: on the computer, the linked phone stays as the window's strong button.
const Scan = ({ problem }: { problem: CameraProblem }): JSX.Element => (
  <Opener label="Escanear">
    {(onClose) => (
      <ScanDialog sample={{ ...simulatedCamera(product("p5")), problem }} onRead={noop} onClose={onClose} />
    )}
  </Opener>
);

export const ScanBlockedSample = (): JSX.Element => <Scan problem="blocked" />;
export const ScanMissingSample = (): JSX.Element => <Scan problem="missing" />;
export const ScanBusySample = (): JSX.Element => <Scan problem="busy" />;

// A product's photo: the shutter is off; on the computer a saved image still works.
const Photo = ({ problem }: { problem: CameraProblem }): JSX.Element => (
  <Opener label="Sacarle una foto">
    {(onClose) => (
      <PhotoWindow
        purpose="product"
        productId="p2"
        title="Sacarle una foto"
        name={product("p2").name}
        size={null}
        sample={{ ...simulatedCamera(product("p2")), problem }}
        onUse={noop}
        onClose={onClose}
      />
    )}
  </Opener>
);

export const PhotoBlockedSample = (): JSX.Element => <Photo problem="blocked" />;
export const PhotoMissingSample = (): JSX.Element => <Photo problem="missing" />;
export const PhotoBusySample = (): JSX.Element => <Photo problem="busy" />;
