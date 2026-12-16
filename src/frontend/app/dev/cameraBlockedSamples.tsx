// RF-GE-06: the camera's window when Chrome has the camera blocked.
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { Button } from "@lib/ui/index";
import { CameraBlocked } from "@domain/CameraBlocked/CameraBlocked";
import { ScanDialog } from "@domain/BarcodeScanner/ScanDialog";
import { PhotoCamera } from "@domain/ProductPhoto/PhotoCamera";
import { products } from "@domain/mocks/products";
import { simulatedCamera } from "@domain/CameraSample/mocks/simulatedCamera";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import type { Product } from "@shared/sell/types";

const noop = (): void => undefined;
const product = (id: string): Product => products.find((each) => each.id === id) as Product;

// The panel alone, as in any camera window.
export const CameraBlockedSample = (): JSX.Element => <CameraBlocked />;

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
export const ScanBlockedSample = (): JSX.Element => (
  <Opener label="Escanear">
    {(onClose) => (
      <ScanDialog
        sample={{ ...simulatedCamera(product("p5")), isBlocked: true }}
        phoneOwner={linkedPhoneOwner}
        onRead={noop}
        onClose={onClose}
      />
    )}
  </Opener>
);

// A product's photo: the shutter is off; on the computer a saved image still works.
export const PhotoBlockedSample = (): JSX.Element => (
  <Opener label="Sacarle una foto">
    {(onClose) => (
      <PhotoCamera
        product={product("p2")}
        sample={{ ...simulatedCamera(product("p2")), isBlocked: true }}
        onUse={noop}
        onClose={onClose}
      />
    )}
  </Opener>
);
