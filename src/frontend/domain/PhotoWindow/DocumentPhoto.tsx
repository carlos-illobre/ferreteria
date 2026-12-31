// RF-GE-19 RF-CO-02 RF-CO-04 RF-RE-03 RF-VE-05: on the computer, the photo of a paper to read (a delivery note, an invoice, a
// receipt, a page of the notebook): the window, and the photo as the file its screen reads.
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { localImages } from "@lib/image/localImages";
import type { DocumentKind } from "@shared/reading/types";
import { documentSample } from "../CameraSample/documentSample";
import { photoKinds } from "./photoKinds";
import { PhotoWindow } from "./PhotoWindow";

export interface DocumentPhotoProps {
  kind: DocumentKind;
  // Under the camera: how much of the month's AI cap is used (RF-GE-08).
  note?: ComponentChildren;
  onPhoto: (photo: File) => void;
  onClose: () => void;
}

const asFile = (photo: Blob): File =>
  photo instanceof File ? photo : new File([photo], "Foto", { type: photo.type });

export const DocumentPhoto = ({ kind, note, onPhoto, onClose }: DocumentPhotoProps): JSX.Element => {
  const [sample] = useState(documentSample);
  const { title, name } = photoKinds[kind];
  const use = (photoUrl: string): void => {
    const photo = localImages.get(photoUrl);
    localImages.forget(photoUrl);
    if (photo) onPhoto(asFile(photo));
  };
  return (
    <PhotoWindow
      purpose={kind}
      productId={null}
      {...{ title, name, sample, note, onClose }}
      size={null}
      onUse={use}
    />
  );
};
