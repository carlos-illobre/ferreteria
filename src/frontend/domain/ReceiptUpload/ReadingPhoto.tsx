// CU-18 RF-GE-10 RF-GE-19: on the computer, the photo of a document while it is read.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { PhotoFigure } from "../PhotoWindow/PhotoFigure";

export interface ReadingPhotoProps {
  photo: Blob;
  caption: string;
}

export const ReadingPhoto = ({ photo, caption }: ReadingPhotoProps): JSX.Element | null => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const own = URL.createObjectURL(photo);
    setUrl(own);
    return () => URL.revokeObjectURL(own);
  }, [photo]);
  return url === null ? null : <PhotoFigure src={url} alt="La foto" caption={caption} />;
};
