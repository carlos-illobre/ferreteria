// CU-09 CU-07 RF-PR-13 RF-VE-10 RF-IN-11: Vender against the backend (ADR-0028); mocks/api.ts has the same
// exports. The products themselves are the device's catalog (domain/DeviceCatalog, ADR-0029).
import { http } from "@lib/http/http";
import { imageSizes } from "@lib/image/imageSizes";
import { shrinkImage } from "@lib/image/shrinkImage";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import type { CatalogSaved } from "@shared/catalog/types";
import type { ChargeDone, ChargeSale, CheckPrices, PriceCheck, SellScreenData } from "@shared/sell/types";
import type { SellData } from "./sellData";

export const getSellData = async (): Promise<SellData> => ({
  ...(await http.get<SellScreenData>("/api/sell/sell")),
  sale: { lines: [], isCharged: false },
  // The linked phone stays invented until the task that brings it (RF-US-06).
  phoneOwner: linkedPhoneOwner,
});

// RF-PR-13: before charging, the server says which products the device priced with old data.
export const checkPrices = (check: CheckPrices): Promise<PriceCheck> =>
  http.post("/api/sell/checkPrices", check);

// CU-09 step 5, ADR-0027 §3: sent 5 s after «Cobrar»; «Reintentar» sends it again with the same key.
export const saveCharge = (sale: ChargeSale, key: string): Promise<ChargeDone> =>
  http.post("/api/sell/charge", sale, key);

// RF-VE-10: null takes the associated code away («Deshacer»). Productos' request (V6).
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
// product names them. null leaves it without photo. Productos' requests (V6).
export const savePhoto = async (productId: string, photo: Blob | null): Promise<CatalogSaved> => {
  if (photo === null) return http.post("/api/catalog/savePhoto", { productId, files: null });
  const [file, thumb] = await Promise.all([
    uploadPhoto(photo),
    shrinkImage(photo, imageSizes.productThumbnail).then(uploadPhoto),
  ]);
  return http.post("/api/catalog/savePhoto", { productId, files: { photo: file, thumb } });
};
