// What a device sent, if it is a sale (ADR-0060 §5).
import * as v from "valibot";
import { offlineSaleSchema } from "@shared/sell/offlineSaleSchema";

export type OfflineSale = v.InferOutput<typeof offlineSaleSchema>;

export const readOfflineSale = (data: unknown): OfflineSale | null => {
  const read = v.safeParse(offlineSaleSchema, data);
  return read.success ? read.output : null;
};
