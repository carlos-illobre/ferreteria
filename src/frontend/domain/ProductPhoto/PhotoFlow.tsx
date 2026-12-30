// RF-IN-11 RNF-08
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { saveWithUndo } from "@modules/ui-kit/client/ui/index";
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
// takes a new one; or it is deleted. Both offer «Deshacer» (RNF-08: «guardar la foto de un producto»).
export const PhotoFlow = ({ product, sample, onSave, onClose }: PhotoFlowProps): JSX.Element => {
  const [isCamera, setIsCamera] = useState(product.photoUrl === null);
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
  return (
    <PhotoViewer
      product={{ ...product, photoUrl: product.photoUrl }}
      onDelete={remove}
      onRetake={() => setIsCamera(true)}
      onClose={onClose}
    />
  );
};
