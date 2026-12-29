// CU-14, RF-CC-04: the products of some account sales, by their id, with what prices them today.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { AccountProduct } from "@shared/customers/types";
import { accountProducts } from "./accountProducts";
import type { OpenSale } from "./openSales";
import { productIdsOf } from "./productIdsOf";

export const productsOfSales = async (
  db: Kysely<Database>,
  sales: OpenSale[],
): Promise<Map<string, AccountProduct>> =>
  new Map((await accountProducts(db, productIdsOf(sales))).map((product) => [product.id, product]));
