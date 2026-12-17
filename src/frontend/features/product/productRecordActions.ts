// CU-08 RF-IN-06 RF-IN-07 RF-IN-08 RF-PR-02 RF-VE-10 RF-IN-11 RF-GE-02: what a product's own screen saves. Each change
// shows at once; a save that fails keeps it on screen, with «Reintentar».
import { saveOrRetry } from "@lib/ui/Toast/saveOrRetry";
import type { ProductFile, StockPlace, WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { saveBarcode, saveMarkup, savePhoto, saveStockPlace, saveWriteOff } from "./api";
import { barcodesAfter } from "./barcodesAfter";
import type { ProductRecord } from "./createProductRecord";
import { keptPhotos } from "./keptPhotos";
import { sendLater } from "./sendLater";

export interface ProductRecordActions {
  // RF-PR-02: the % chosen is remembered for the product's next sale.
  setMarkup: (markup: number) => void;
  savePlace: (place: StockPlace) => void;
  // A write-off takes the units out of the stock; «Deshacer» puts them back (RF-IN-08).
  writeOff: (writeOff: WriteOff, isUndo: boolean) => void;
  // «Asociar otro código»: the code read joins the product's (RF-VE-10); the previous one, «Deshacer».
  saveBarcode: (code: string | null) => void;
  savePhoto: (photoUrl: string | null) => void;
}

const patchFile = (store: ProductRecord, patch: Partial<ProductFile>): void => {
  store.file.value = { ...store.file.value, ...patch };
};

const patchFileProduct = (store: ProductRecord, patch: Partial<Product>): void =>
  patchFile(store, { product: { ...store.file.value.product, ...patch } });

const textsOf = (what: string) => ({ text: `No se pudo guardar ${what}`, retriedText: `Se guardó ${what}` });

// RF-IN-08, ADR-0027 §3: sent 5 s later; «Deshacer» drops it before it goes.
const writeOffs = (store: ProductRecord): ProductRecordActions["writeOff"] => {
  const waiting = new Map<WriteOff, () => void>();
  return (writeOff, isUndo) => {
    const { stock } = store.file.value.product;
    patchFileProduct(store, { stock: (stock ?? 0) + (isUndo ? writeOff.quantity : -writeOff.quantity) });
    if (isUndo) {
      waiting.get(writeOff)?.();
      return;
    }
    waiting.set(
      writeOff,
      sendLater((key) => saveWriteOff(writeOff, key), textsOf("la baja")),
    );
  };
};

// RF-VE-10: the product shows the code associated, else the list's.
const barcodeSaver =
  (store: ProductRecord): ProductRecordActions["saveBarcode"] =>
  (code) => {
    const barcodes = barcodesAfter(store.file.value.barcodes, code);
    patchFile(store, { barcodes });
    patchFileProduct(store, { barcode: code ?? barcodes[0]?.code ?? null });
    void saveOrRetry(() => saveBarcode(store.file.value.product.id, code), textsOf("el código de barras"));
  };

// RF-IN-11: the image of the photo before is kept for «Deshacer»; the saves go one after the other, so
// «Deshacer» never reaches the server before the photo it undoes.
const photoSaver = (store: ProductRecord): ProductRecordActions["savePhoto"] => {
  const photos = keptPhotos();
  let queue = Promise.resolve();
  return (photoUrl) => {
    const { id, photoUrl: before } = store.file.value.product;
    photos.keep(before);
    patchFileProduct(store, { photoUrl });
    const save = async (): Promise<unknown> => {
      await photos.kept(before);
      return savePhoto(id, photoUrl === null ? null : await photos.imageOf(photoUrl));
    };
    queue = queue.then(() => saveOrRetry(save, textsOf("la foto")));
  };
};

export const productRecordActions = (store: ProductRecord): ProductRecordActions => ({
  setMarkup: (markup) => {
    store.markup.value = markup;
    void saveOrRetry(() => saveMarkup(store.file.value.product.id, markup), textsOf("el porcentaje"));
  },
  savePlace: (place) => {
    patchFile(store, place);
    void saveOrRetry(
      () => saveStockPlace(store.file.value.product.id, place),
      textsOf("la ubicación y el mínimo"),
    );
  },
  writeOff: writeOffs(store),
  saveBarcode: barcodeSaver(store),
  savePhoto: photoSaver(store),
});
