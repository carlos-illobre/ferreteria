// RF-IN-11 ADR-0026 §1: a saved image as a product's photo: used as it is, shrunk.
import { imageSizes } from "@lib/image/imageSizes";
import { localImages } from "@lib/image/localImages";
import { shrinkImage } from "@lib/image/shrinkImage";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";

// One the browser cannot open (an iPhone's HEIC, a file that is no image).
const unopened = (): void =>
  void showToast({ text: "Esa foto no se puede abrir acá. Probá con una JPG o PNG.", icon: "image" });

export const pickImage = (file: File, onUse: (photoUrl: string) => void): void =>
  void shrinkImage(file, imageSizes.product).then((image) => onUse(localImages.add(image)), unopened);
