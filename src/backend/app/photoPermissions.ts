// RF-GE-19, RF-US-22, ADR-0047 §3: what each photo asks of whoever asks the phone for it, takes it or receives it: the
// permission of the screen it is for, the same that saving a product's photo or reading that document asks.
import { readerPermissions } from "@backend/reading/readerPermissions";
import type { PermissionId } from "@modules/access/shared/types";
import type { PhotoPurpose } from "@shared/phonePhoto/types";

export const purposePermissions: Record<PhotoPurpose, PermissionId> = {
  ...readerPermissions,
  product: "products.edit",
};

// Any of them opens the routes; the photo's own is asked then.
export const photoPermissions = Object.values(purposePermissions);
