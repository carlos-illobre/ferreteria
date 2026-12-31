// The photo the computer asks the user's phone for (RF-US-04, RF-GE-19, ADR-0030 §2; ADR-0028 §3): what the client
// sends, checked by the server. Each ask has an id of its own and says what the photo is of.
import * as v from "valibot";
import { idSchema } from "../bounds/idSchema";

export const photoPurposeSchema = v.picklist(["product", "deliveryNote", "invoice", "notebook", "receipt"]);

// Which ask: what the phone answers with, next to the photo itself.
export const photoAskSchema = v.object({ id: idSchema, purpose: photoPurposeSchema });

// The computer asks, or ends that ask (the phone's camera closes). productId: whose photo, only of a product.
export const askPhotoSchema = v.object({
  ...photoAskSchema.entries,
  isOpen: v.boolean(),
  productId: v.nullable(idSchema),
});
