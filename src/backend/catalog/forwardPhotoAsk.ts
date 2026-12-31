// POST /api/catalog/askProductPhoto (RF-IN-11, RF-US-04, ADR-0030 §2): the computer asks the user's phone to open its
// camera for a product, which it names, or ends that ask.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { events } from "@backend/app/events";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AskProductPhoto } from "@shared/catalog/types";

const nameOf = async (c: Context<AppEnv>, productId: string): Promise<string> => {
  const product = await c.var.db
    .selectFrom("product")
    .select("name")
    .where("id", "=", productId)
    .executeTakeFirst();
  if (!product) throw new ApiError(404, "product_not_found", "The product does not exist.");
  return product.name;
};

export const forwardPhotoAsk = async (
  c: Context<AppEnv>,
  { id, productId }: AskProductPhoto,
): Promise<{ id: string }> => {
  const productName = productId === null ? null : await nameOf(c, productId);
  events.send(c.var.session.userId, "askProductPhoto", { id, productName });
  return { id };
};
