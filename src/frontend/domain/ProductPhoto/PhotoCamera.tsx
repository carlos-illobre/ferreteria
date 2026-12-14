// RF-IN-11 RNF-08
import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { Button, CameraView, Icon, Overlay, useViewport } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import type { CameraSample } from "../CameraSample/CameraSample";
import styles from "./ProductPhoto.module.css";

export interface PhotoCameraProps {
  product: Product;
  sample: CameraSample;
  onUse: (photoUrl: string) => void;
  onClose: () => void;
}

const titleOf = (hasPhoto: boolean, isPhone: boolean): string => {
  if (!hasPhoto) return "Sacarle una foto";
  return isPhone ? "Otra foto" : "Sacarle otra foto";
};

// On the computer a saved image also works (docs/ux/lineamientos.md, photo rule).
const FileButton = ({ onPick }: { onPick: () => void }): JSX.Element => {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Button variant="plain" size="sm" onClick={() => input.current?.click()}>
      <Icon name="upload" size="s" />
      Elegir un archivo
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => event.currentTarget.files?.length && onPick()}
      />
    </Button>
  );
};

interface ShotRowProps {
  name: string;
  isTaken: boolean;
  isPhone: boolean;
  onShoot: () => void;
}

// The product's name, the shutter in the middle and, on the computer, a saved file.
const ShotRow = ({ name, isTaken, isPhone, onShoot }: ShotRowProps): JSX.Element => (
  <div class={styles.camRow}>
    <span class={styles.camName}>{name}</span>
    <button
      type="button"
      class={`${styles.shutter} ${isTaken ? styles.again : ""}`}
      aria-label={isTaken ? "Sacarla de nuevo" : "Sacar la foto"}
      onClick={onShoot}
    />
    {isPhone ? <span /> : <FileButton onPick={onShoot} />}
  </div>
);

const CameraFoot = ({
  isTaken,
  onUse,
  onClose,
}: {
  isTaken: boolean;
  onUse: () => void;
  onClose: () => void;
}): JSX.Element => (
  <>
    <Button variant="plain" onClick={onClose}>
      Cancelar
    </Button>
    <span class={styles.spacer} />
    <Button variant="primary" isDisabled={!isTaken} onClick={onUse}>
      Usar esta foto
    </Button>
  </>
);

// The camera to photograph a product: shoot, check it, and use it or shoot again
// (docs/ux/maqueta/fb.js FB.takePhoto).
export const PhotoCamera = ({ product, sample, onUse, onClose }: PhotoCameraProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const [shots, setShots] = useState(0);
  const isTaken = shots > 0;
  const foot = <CameraFoot isTaken={isTaken} onUse={() => onUse(sample.photo)} onClose={onClose} />;
  const shoot = (): void => setShots(shots + 1);
  return (
    <Overlay
      title={titleOf(product.photoUrl !== null, isPhone)}
      icon={isPhone ? undefined : "camera"}
      foot={foot}
      onClose={onClose}
    >
      <div class={styles.stack}>
        {/* The shot flies into the thumbnail when it is used (photoMorph). */}
        <div data-photo-shot>
          <CameraView
            scene={sample.scene}
            look="photo"
            hint={isTaken ? "¿Se ve bien? Si no, sacala de nuevo" : "Centrá el producto en el recuadro"}
            isDone={isTaken}
            shot={shots}
          />
        </div>
        <ShotRow name={product.name} isTaken={isTaken} isPhone={isPhone} onShoot={shoot} />
      </div>
    </Overlay>
  );
};
