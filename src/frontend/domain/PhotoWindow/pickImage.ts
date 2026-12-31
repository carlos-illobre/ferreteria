// RF-GE-19 RF-IN-11 ADR-0026 §1: a saved image in place of a photo, used as it is; a product's, shrunk here (a document's is
// shrunk as it goes to be read).
import type { ImageSize } from "@lib/image/imageSizes";
import { localImages } from "@lib/image/localImages";
import { shrinkImage } from "@lib/image/shrinkImage";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";

// One the browser cannot open (an iPhone's HEIC, a file that is no image).
const unopened = (): void =>
  void showToast({ text: "Esa foto no se puede abrir acá. Probá con una JPG o PNG.", icon: "image" });

export const pickImage = (file: File, size: ImageSize | null, onUse: (photoUrl: string) => void): void => {
  if (!size) return onUse(localImages.add(file));
  void shrinkImage(file, size).then((image) => onUse(localImages.add(image)), unopened);
};
