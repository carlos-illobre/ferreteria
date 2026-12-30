// RF-IN-11 ADR-0035 §4 ADR-0026 §1: shooting a product's photo, with the simulated camera or the device's.
import type { RefObject } from "preact";
import { useState } from "preact/hooks";
import { imageSizes } from "@lib/image/imageSizes";
import { localImages } from "@lib/image/localImages";
import { shrinkImage } from "@lib/image/shrinkImage";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { grabFrame } from "@modules/ui-kit/client/ui/index";
import type { CameraSample } from "../CameraSample/CameraSample";

export interface PhotoShot {
  // Each shot fires the viewfinder's flash; 0: nothing taken.
  shots: number;
  // The photo to use, once it is ready.
  photo: string | null;
  shoot: () => void;
  // On the computer, a saved image: used as it is, shrunk.
  pick: (file: File) => void;
}

// The product's photo is shrunk on the device (ADR-0026 §1); its address stands for it until it is uploaded.
const shrunkUrl = async (image: Blob): Promise<string> =>
  localImages.add(await shrinkImage(image, imageSizes.product));

// One the browser cannot open (an iPhone's HEIC, a file that is no image).
const unopened = (): void =>
  void showToast({ text: "Esa foto no se puede abrir acá. Probá con una JPG o PNG.", icon: "image" });

// With the device's camera the frame stays still to check it; shooting again goes back to the live image.
const useDeviceShot = (
  video: RefObject<HTMLVideoElement | null>,
  onUse: (photo: string) => void,
): PhotoShot => {
  const [shots, setShots] = useState(0);
  const [photo, setPhoto] = useState<string | null>(null);
  const shoot = async (): Promise<void> => {
    const live = video.current;
    if (!live?.videoWidth) return;
    if (shots) {
      setShots(0);
      setPhoto(null);
      return void live.play();
    }
    live.pause();
    setShots(1);
    setPhoto(await shrunkUrl(await grabFrame(live)));
  };
  return {
    shots,
    photo,
    shoot: () => void shoot(),
    pick: (file) => void shrunkUrl(file).then(onUse, unopened),
  };
};

export const usePhotoShot = (
  sample: CameraSample | null,
  video: RefObject<HTMLVideoElement | null>,
  onUse: (photo: string) => void,
): PhotoShot => {
  const device = useDeviceShot(video, onUse);
  const [shots, setShots] = useState(0);
  if (!sample) return device;
  const shoot = (): void => setShots(shots + 1);
  return { shots, photo: shots ? sample.photo : null, shoot, pick: shoot };
};
