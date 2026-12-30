// RF-IN-11 RNF-08 ADR-0026 §3: a product's new photo is saved; the image of the one before is kept for «Deshacer».
// The saves go one after the other, so «Deshacer» never reaches the server before the photo it undoes.
import { photoFailure } from "./photoFailure";
import { photoKeeper } from "./photoKeeper";
import { savePhoto } from "./productEditsApi";
import { saveProductChange } from "./saveProductChange";

export interface PhotoChange {
  productId: string;
  // The photo it showed until now (null: none).
  before: string | null;
  photoUrl: string | null;
}

// One per screen: its photos kept and its queue of saves.
export const photoSaver = (): ((change: PhotoChange) => void) => {
  const photos = photoKeeper();
  let queue = Promise.resolve();
  return ({ productId, before, photoUrl }) => {
    photos.keep(before);
    const save = async (): Promise<unknown> => {
      await photos.kept(before);
      return savePhoto(productId, photoUrl === null ? null : await photos.imageOf(photoUrl));
    };
    const what = photoUrl === null ? "el cambio de la foto" : "la foto";
    queue = queue.then(() => saveProductChange(what, save, { why: photoFailure }));
  };
};
