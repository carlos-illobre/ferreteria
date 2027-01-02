// CU-13 step 4, RF-CO-08, RF-IN-09: the confirmed lines as they enter: each listed product must be one of the
// supplier's (404 otherwise); a line without one creates its provisional product from what was read, at the price
// read (without one, none: RF-PR-08), and a line of it with nothing arrived is dropped. Nothing left: 400.
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import { generalVat } from "@backend/app/generalVat";
import { newId } from "@backend/app/newId";
import { unitOfRow } from "@backend/app/unitOfRow";
import type { Database } from "@backend/db/schema";
import { productSearchText } from "@shared/catalog/productSearchText";
import type { SaveReceiving } from "@shared/receive/types";
import { toE4 } from "@shared/units/toE4";

type Trx = Transaction<Database>;
type SentLine = SaveReceiving["lines"][number];

export interface EnteringLine {
  productId: string;
  name: string;
  isProvisional: boolean;
  readText: string;
  quantity: number;
  // RF-IN-09: the stock adds quantity × units per pack.
  unitsPerPack: number;
  // RF-VE-18: and by how much of its unit of sale each one brings.
  content: number;
  price: number;
}

export interface LinesToEnter {
  supplierId: string;
  lines: SentLine[];
  now: Date;
}

// RF-CO-08: without code, brand nor presentation; the delivery note's price is without VAT.
const createProvisional = async (trx: Trx, given: LinesToEnter, line: SentLine): Promise<EnteringLine> => {
  const name = (line.provisionalName ?? line.readText).trim();
  if (!name) throw new ApiError(400, "invalid_value", "A line without a product needs what was read.");
  const id = newId(given.now);
  const vat = await generalVat(trx);
  await trx
    .insertInto("product")
    .values({
      ...{ id, supplier_id: given.supplierId, code: null, name, brand: null, presentation: null },
      ...{ search_text: productSearchText({ name, brand: null, code: null, presentation: null }) },
      ...{ units_per_pack: null, list_price_e4: line.price > 0 ? toE4(line.price) : null },
      ...{ is_list_with_vat: 0, ...vat, supplier_price_e4: null, quantity_note: null },
      ...{ offer_price_e4: null, offer_until_day: null, unit: null, unit_content_milli: null },
      ...{ sale_step_milli: null },
      ...{ status: "provisional", stock_milli: 0, is_counted: 0, location: null, min_stock_milli: null },
      ...{ last_markup_e2: null, photo_hash: null, thumb_hash: null, list_sheet: null },
      ...{ linked_product_id: null, catalog_version: 0, created_at: given.now.toISOString() },
    })
    .execute();
  return { ...line, productId: id, name, isProvisional: true, unitsPerPack: 1, content: 1 };
};

const listed = async (trx: Trx, given: LinesToEnter, line: SentLine & { productId: string }) => {
  const product = await trx
    .selectFrom("product")
    .select(["name", "units_per_pack", "unit", "unit_content_milli"])
    .where("id", "=", line.productId)
    .where("supplier_id", "=", given.supplierId)
    .where("linked_product_id", "is", null)
    .executeTakeFirst();
  if (!product) throw new ApiError(404, "product_not_found", "A product is not of the supplier.");
  const { productId, readText, quantity, price } = line;
  const unitsPerPack = product.units_per_pack ?? 1;
  const content = unitOfRow(product).content ?? 1;
  const packs = { quantity, unitsPerPack, content };
  return { productId, name: product.name, isProvisional: false, readText, ...packs, price };
};

export const enteringLines = async (trx: Trx, given: LinesToEnter): Promise<EnteringLine[]> => {
  const entering: EnteringLine[] = [];
  for (const line of given.lines) {
    const { productId } = line;
    if (productId !== null) entering.push(await listed(trx, given, { ...line, productId }));
    else if (line.quantity > 0) entering.push(await createProvisional(trx, given, line));
  }
  if (!entering.length) throw new ApiError(400, "nothing_received", "No line brings a product.");
  return entering;
};
