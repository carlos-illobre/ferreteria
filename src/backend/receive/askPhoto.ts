// POST /api/receive/askPhoto (RF-GE-19, RF-US-04, ADR-0030 §2): the computer asks the user's phone to open its camera for a
// photo of one of its screens, naming the product if it is of one, or ends that ask.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { events } from "@backend/app/events";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AskPhoto, PhotoAskId } from "@shared/phonePhoto/types";
import { mustTakePhoto } from "./mustTakePhoto";

const nameOf = async (c: Context<AppEnv>, productId: string | null): Promise<string> => {
  const product = await c.var.db
    .selectFrom("product")
    .select("name")
    .where("id", "=", productId ?? "")
    .executeTakeFirst();
  if (!product) throw new ApiError(404, "product_not_found", "The product does not exist.");
  return product.name;
};

export const askPhoto = async (
  c: Context<AppEnv>,
  { id, purpose, isOpen, productId }: AskPhoto,
): Promise<PhotoAskId> => {
  mustTakePhoto(c, purpose);
  const productName = purpose === "product" && isOpen ? await nameOf(c, productId) : null;
  events.send(c.var.session.userId, "photoAsk", { id, purpose, isOpen, productName });
  return { id, purpose };
};
