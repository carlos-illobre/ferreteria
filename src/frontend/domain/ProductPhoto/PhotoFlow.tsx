// RF-IN-11 RNF-08
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { ConfirmDialog, saveWithUndo } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import type { CameraSample } from "../CameraSample/CameraSample";
import { PhotoCamera } from "./PhotoCamera";
import { PhotoViewer } from "./PhotoViewer";

export interface PhotoFlowProps {
  product: Product;
  sample: CameraSample | null;
  // Saves the photo (null: back to none).
  onSave: (photoUrl: string | null) => void;
  onClose: () => void;
}

// Tapping a product's photo enlarges it; from there, or straight away when it has none, the camera
// takes a new one; or it is deleted, which asks first. Both offer «Deshacer» (RNF-08: «guardar la foto de un producto»).
export const PhotoFlow = ({ product, sample, onSave, onClose }: PhotoFlowProps): JSX.Element => {
  const [isCamera, setIsCamera] = useState(product.photoUrl === null);
  const [isAsking, setIsAsking] = useState(false);
  const use = (photoUrl: string): void => {
    const text = `Se guardó la foto de «${product.name}»`;
    saveWithUndo({ save: onSave, before: product.photoUrl, after: photoUrl, text, isOk: true });
    onClose();
  };
  const remove = (): void => {
    const text = `Se borró la foto de «${product.name}»`;
    saveWithUndo({ save: onSave, before: product.photoUrl, after: null, text, isOk: true });
    onClose();
  };
  if (isCamera || product.photoUrl === null)
    return <PhotoCamera product={product} sample={sample} onUse={use} onClose={onClose} />;
  if (isAsking)
    return (
      <ConfirmDialog
        title="¿Borrar la foto?"
        icon="trash-2"
        confirmLabel="Borrar la foto"
        onClose={() => setIsAsking(false)}
        onConfirm={remove}
      >
        «{product.name}» queda sin foto en la compu y en los celulares.
      </ConfirmDialog>
    );
  return (
    <PhotoViewer
      product={{ ...product, photoUrl: product.photoUrl }}
      onDelete={() => setIsAsking(true)}
      onRetake={() => setIsCamera(true)}
      onClose={onClose}
    />
  );
};
