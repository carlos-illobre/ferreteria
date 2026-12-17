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

// RF-VE-10: null takes the associated code away («Deshacer»).
export const saveBarcode = (productId: string, barcode: string | null): Promise<CatalogSaved> =>
  http.post("/api/catalog/barcode", { productId, barcode });

const uploadPhoto = async (image: Blob): Promise<string> =>
  (await http.upload<{ file: string }>("/api/catalog/photo", image)).file;

// RF-IN-11, ADR-0026 §1: the photo comes already shrunk (a blob: of the camera, or the address of the photo
// before, on «Deshacer»); its thumbnail is made here. Both go up, then the product names them.
export const savePhoto = async (productId: string, photoUrl: string | null): Promise<CatalogSaved> => {
  if (photoUrl === null) return http.post("/api/catalog/savePhoto", { productId, files: null });
  const image = await (await fetch(photoUrl)).blob();
  const [photo, thumb] = await Promise.all([
    uploadPhoto(image),
    shrinkImage(image, imageSizes.productThumbnail).then(uploadPhoto),
  ]);
  return http.post("/api/catalog/savePhoto", { productId, files: { photo, thumb } });
};
