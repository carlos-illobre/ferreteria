// RF-IN-11 RNF-08
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { showToast } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import type { CameraSample } from "../CameraSample/CameraSample";
import { PhotoCamera } from "./PhotoCamera";
import { PhotoViewer } from "./PhotoViewer";
import { photoMorph } from "./photoMorph";

export interface PhotoFlowProps {
  product: Product;
  sample: CameraSample;
  // Saves the photo (null: back to none).
  onSave: (photoUrl: string | null) => void;
  onClose: () => void;
}

// Tapping a product's photo enlarges it; from there, or straight away when it has none, the camera
// takes a new one. Saving offers «Deshacer» (RNF-08: «guardar la foto de un producto»).
export const PhotoFlow = ({ product, sample, onSave, onClose }: PhotoFlowProps): JSX.Element => {
  const [isCamera, setIsCamera] = useState(product.photoUrl === null);
  const use = (photoUrl: string): void => {
    const before = product.photoUrl;
    photoMorph.keep(() => {
      onSave(photoUrl);
      onClose();
      showToast({ text: `Se guardó la foto de «${product.name}»`, isOk: true, onUndo: () => onSave(before) });
    });
  };
  if (isCamera || product.photoUrl === null)
    return <PhotoCamera product={product} sample={sample} onUse={use} onClose={onClose} />;
  return (
    <PhotoViewer
      product={{ ...product, photoUrl: product.photoUrl }}
      onRetake={() => setIsCamera(true)}
      onClose={() => photoMorph.close(onClose)}
    />
  );
};
