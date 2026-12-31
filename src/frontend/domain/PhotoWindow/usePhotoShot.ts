// RF-GE-19 ADR-0035 §4 ADR-0026 §1: shooting a photo, with the simulated camera or the device's.
import type { RefObject } from "preact";
import { useState } from "preact/hooks";
import type { ImageSize } from "@lib/image/imageSizes";
import { localImages } from "@lib/image/localImages";
import { shrinkImage } from "@lib/image/shrinkImage";
import { grabFrame } from "@modules/ui-kit/client/ui/index";
import type { CameraSample } from "../CameraSample/CameraSample";
import { pickImage } from "./pickImage";

export interface PhotoShot {
  // Each shot fires the viewfinder's flash; 0: nothing taken.
  shots: number;
  // The photo to use, once it is ready.
  photo: string | null;
  shoot: () => void;
  // On the computer, a saved image: used as it is.
  pick: (file: File) => void;
}

export interface PhotoShotOf {
  // The simulated camera (mocks mode); null: the device's camera.
  sample: CameraSample | null;
  video: RefObject<HTMLVideoElement | null>;
  // How much it is shrunk here; null: whole.
  size: ImageSize | null;
  onUse: (photo: string) => void;
}

// Its address stands for the photo until it is uploaded.
const urlOf = async (image: Blob, size: ImageSize | null): Promise<string> =>
  localImages.add(size ? await shrinkImage(image, size) : image);

// With the device's camera the frame stays still to check it; shooting again goes back to the live image.
const useDeviceShot = ({ video, size, onUse }: PhotoShotOf): PhotoShot => {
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
    setPhoto(await urlOf(await grabFrame(live), size));
  };
  return {
    shots,
    photo,
    shoot: () => void shoot(),
    pick: (file) => pickImage(file, size, onUse),
  };
};

export const usePhotoShot = (of: PhotoShotOf): PhotoShot => {
  const { sample } = of;
  const device = useDeviceShot(of);
  const [shots, setShots] = useState(0);
  if (!sample) return device;
  const shoot = (): void => setShots(shots + 1);
  return { shots, photo: shots ? sample.photo : null, shoot, pick: shoot };
};
