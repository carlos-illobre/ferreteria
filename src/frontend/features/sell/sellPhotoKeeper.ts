// RF-IN-11 RNF-08 ADR-0026 §3: the images of the photos a product showed, kept on the device: the server deletes
// a replaced photo's file, and «Deshacer» uploads the one kept here again. The same as
// features/catalog/photoKeeper.ts.
import { getPhoto } from "./api";

export interface SellPhotoKeeper {
  // Keeps the image of a photo about to be replaced (null: there was none).
  keep: (photoUrl: string | null) => void;
  // Resolves once that image is kept (or could not be), so the server does not delete it first.
  kept: (photoUrl: string | null) => Promise<unknown>;
  // The image of a photo: the one kept, or else what its address shows now.
  imageOf: (photoUrl: string) => Promise<Blob>;
}

export const sellPhotoKeeper = (): SellPhotoKeeper => {
  const images = new Map<string, Promise<Blob | null>>();
  const kept = (photoUrl: string | null): Promise<unknown> => images.get(photoUrl ?? "") ?? Promise.resolve();
  return {
    keep: (photoUrl) => {
      if (photoUrl !== null && !images.has(photoUrl))
        images.set(
          photoUrl,
          getPhoto(photoUrl).catch(() => null),
        );
    },
    kept,
    imageOf: async (photoUrl) => (await images.get(photoUrl)) ?? getPhoto(photoUrl),
  };
};
