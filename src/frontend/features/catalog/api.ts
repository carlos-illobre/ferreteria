// CU-06 RF-VE-10 RF-IN-11: Productos against the backend (ADR-0028); mocks/api.ts has the same exports. The
// products themselves are the device's catalog (domain/DeviceCatalog, ADR-0029).
import { http } from "@lib/http/http";
import { imageSizes } from "@lib/image/imageSizes";
import { shrinkImage } from "@lib/image/shrinkImage";
import type { CatalogSaved, CatalogScreenData } from "@shared/catalog/types";
import type { CatalogData } from "./catalogData";

export const getCatalogData = async (): Promise<CatalogData> => {
  const { suppliers, markups } = await http.get<CatalogScreenData>("/api/catalog/catalog");
  // The linked phone comes with the sign-in by QR and its presence (CU-01, V2): until then, none.
  return {
    suppliers,
    total: null,
    settings: { markups },
    phoneOwner: null,
    query: "",
    supplier: null,
    openId: null,
  };
};

// RF-PR-02: the % chosen, remembered for the product's next sale (the request of its own screen).
export const saveMarkup = (productId: string, markup: number): Promise<CatalogSaved> =>
  http.post("/api/product/markup", { productId, markup });

// RF-VE-10: null takes the associated code away («Deshacer»).
export const saveBarcode = (productId: string, barcode: string | null): Promise<CatalogSaved> =>
  http.post("/api/catalog/barcode", { productId, barcode });

const uploadPhoto = async (image: Blob): Promise<string> =>
  (await http.upload<{ file: string }>("/api/catalog/photo", image)).file;

// RF-IN-11: the image a photo address shows (a blob: of the camera, or the product's photo on the server).
export const getPhoto = async (photoUrl: string): Promise<Blob> => {
  const response = await fetch(photoUrl);
  if (!response.ok) throw new Error(`The photo is gone (${response.status}).`);
  return response.blob();
};

// RF-IN-11, ADR-0026 §1: the photo comes already shrunk; its thumbnail is made here. Both go up, then the
// product names them. null leaves it without photo.
export const savePhoto = async (productId: string, photo: Blob | null): Promise<CatalogSaved> => {
  if (photo === null) return http.post("/api/catalog/savePhoto", { productId, files: null });
  const [file, thumb] = await Promise.all([
    uploadPhoto(photo),
    shrinkImage(photo, imageSizes.productThumbnail).then(uploadPhoto),
  ]);
  return http.post("/api/catalog/savePhoto", { productId, files: { photo: file, thumb } });
};
