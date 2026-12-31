// What the computer and the user's phone tell each other about a photo (RF-US-04, RF-GE-19).
import type { InferOutput } from "valibot";
import type { askPhotoSchema, photoAskSchema, photoPurposeSchema } from "./schemas";

export type PhotoPurpose = InferOutput<typeof photoPurposeSchema>;
export type PhotoAskId = InferOutput<typeof photoAskSchema>;
export type AskPhoto = InferOutput<typeof askPhotoSchema>;
