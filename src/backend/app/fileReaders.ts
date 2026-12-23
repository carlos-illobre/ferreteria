// RF-US-19 RF-US-24, ADR-0047 §3, ADR-0026 §6 (audit S1: SRV-5, UI-5): who may read a stored file. Its owners are
// the rows that name it, so nothing is recorded at upload and a permission taken away rules on the next request.
// Files are named by their content, so one file may have several owners: the permission of any screen that shows
// one of them is enough. A file no row names is nobody's.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { readerPermissions } from "@backend/reading/readerPermissions";
import type { PermissionId } from "@modules/access/shared/types";
import { catalogReaders } from "@shared/catalog/catalogReaders";
import type { StoredFileKind } from "./fileKinds";

// The screens that show each kind of owner's file.
const shownBy = {
  // Every finder, Pedidos and a customer's purchases (Clientes).
  productPhoto: [...catalogReaders, "customers.view"],
  // Clientes and the customer chosen in Vender.
  customerLogo: ["customers.view", "sell.charge"],
  feedbackShot: ["feedback.manage"],
  supplierSheet: ["lists.import"],
} satisfies Record<string, readonly PermissionId[]>;

// Whoever holds none of these sees no file at all (the route's guard).
export const everyFileReader: PermissionId[] = [
  ...new Set([...Object.values(shownBy).flat(), ...Object.values(readerPermissions)]),
];

export interface FileReaders {
  readers: PermissionId[];
  // A product's photo or a customer's logo, which the browser keeps for good.
  isCatalogImage: boolean;
}

interface Owner {
  readers: readonly PermissionId[];
  isCatalogImage: boolean;
}

const ownerIf = async (
  query: { executeTakeFirst: () => Promise<unknown> },
  owner: Owner,
): Promise<Owner[]> => ((await query.executeTakeFirst()) === undefined ? [] : [owner]);

// The image columns name «<hash>.webp».
const imageOwners = (db: Kysely<Database>, hash: string): Promise<Owner[]>[] => [
  ownerIf(
    db
      .selectFrom("product")
      .select("id")
      .where((eb) => eb.or([eb("photo_hash", "=", hash), eb("thumb_hash", "=", hash)])),
    { readers: shownBy.productPhoto, isCatalogImage: true },
  ),
  ownerIf(db.selectFrom("customer").select("id").where("logo_hash", "=", hash), {
    readers: shownBy.customerLogo,
    isCatalogImage: true,
  }),
  ownerIf(db.selectFrom("feedback_shot").select("report_id").where("file_hash", "=", hash), {
    readers: shownBy.feedbackShot,
    isCatalogImage: false,
  }),
  // A document photo waiting for its reading: the screen that read it (one photo may have been read on several).
  db
    .selectFrom("ai_reading")
    .select("kind")
    .where("file_hash", "=", hash)
    .execute()
    .then((rows) => rows.map(({ kind }) => ({ readers: [readerPermissions[kind]], isCatalogImage: false }))),
];

const sheetOwners = (
  db: Kysely<Database>,
  hash: string,
  kind: Exclude<StoredFileKind, "webp">,
): Promise<Owner[]> =>
  ownerIf(
    db.selectFrom("supplier_sheet").select("id").where("file_hash", "=", hash).where("file_kind", "=", kind),
    { readers: shownBy.supplierSheet, isCatalogImage: false },
  );

export const fileReaders = async (
  db: Kysely<Database>,
  hash: string,
  kind: StoredFileKind,
): Promise<FileReaders> => {
  const owners = (
    await Promise.all(kind === "webp" ? imageOwners(db, hash) : [sheetOwners(db, hash, kind)])
  ).flat();
  return {
    readers: [...new Set(owners.flatMap((owner) => owner.readers))],
    isCatalogImage: owners.some((owner) => owner.isCatalogImage),
  };
};
