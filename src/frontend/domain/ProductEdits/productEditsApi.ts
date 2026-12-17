// CU-06 CU-08 RF-VE-10 RF-IN-06 RF-IN-07 RF-IN-08 RF-IN-11 RF-PR-02: what any screen changes of a product, against
// the requests of Productos (V6) and Ficha de producto (V8) (ADR-0028). Mocks mode puts mocks/productEditsApi.ts in
// its place.
import { http } from "@lib/http/http";
import { imageSizes } from "@lib/image/imageSizes";
import { shrinkImage } from "@lib/image/shrinkImage";
import type { CatalogSaved, StockPlace, WriteOff } from "@shared/catalog/types";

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

// RF-PR-02: the % chosen, remembered for the product's next sale.
export const saveMarkup = (productId: string, markup: number): Promise<CatalogSaved> =>
  http.post("/api/product/markup", { productId, markup });

// RF-IN-06, RF-IN-07: both optional.
export const saveStockPlace = (productId: string, place: StockPlace): Promise<StockPlace> =>
  http.post("/api/product/place", { productId, ...place });

// RF-IN-08, ADR-0027 §3: sent 5 s after it shows; «Reintentar» sends it again with the same key.
export const saveWriteOff = (writeOff: WriteOff, key: string): Promise<CatalogSaved> =>
  http.post("/api/product/writeOff", writeOff, key);
