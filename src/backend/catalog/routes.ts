// Productos and the catalog on the device (CU-06, RF-VE-01, RF-VE-10, RF-IN-11, RF-US-06, RF-LP-19; ADR-0029,
// ADR-0030 §2): the screen, the rows changed since a version, the whole catalog, a barcode, a photo and what the
// phone does for the computer, which asks for it: a scan or a product's photo.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { events } from "@backend/app/events";
import { saveFile } from "@backend/app/saveFile";
import { validBody } from "@modules/request-guard/server/validBody";
import { catalogReaders } from "@shared/catalog/catalogReaders";
import {
  askPhoneScanSchema,
  askProductPhotoSchema,
  forwardProductPhotoSchema,
  forwardScanSchema,
  removeBarcodeSchema,
  saveBarcodeSchema,
  savePhotoSchema,
} from "@shared/catalog/schemas";
import { catalogChanges } from "./catalogChanges";
import { catalogScreen } from "./catalogScreen";
import { forwardPhotoAsk } from "./forwardPhotoAsk";
import { forwardProductPhoto } from "./forwardProductPhoto";
import { fullCatalog } from "./fullCatalog";
import { removeBarcode } from "./removeBarcode";
import { saveBarcode } from "./saveBarcode";
import { saveProductPhoto } from "./saveProductPhoto";

export const routes = new Hono<AppEnv>()
  .get("/catalog", allow("products.view"), async (c) => c.json(await catalogScreen(c.var.db)))
  .get("/changes", allow.anyOf(...catalogReaders), async (c) => c.json(await catalogChanges(c)))
  .get("/full", allow.anyOf(...catalogReaders), fullCatalog)
  .post(
    "/barcode",
    allow("products.edit"),
    audit("catalog.barcodeSaved", { edits: ["product_barcode"] }),
    async (c) => c.json(await saveBarcode(c, await validBody(c, saveBarcodeSchema))),
  )
  .post(
    "/removeBarcode",
    allow("products.edit"),
    audit("catalog.barcodeRemoved", { edits: ["product_barcode"] }),
    async (c) => c.json(await removeBarcode(c, await validBody(c, removeBarcodeSchema))),
  )
  // ADR-0026 §1: the photo and its thumbnail, each already shrunk to WebP on the device.
  .post("/photo", allow("products.edit"), async (c) => c.json({ file: await saveFile(c, ["webp"]) }))
  .post(
    "/savePhoto",
    allow("products.edit"),
    audit("catalog.photoSaved", { edits: ["product"] }),
    async (c) => c.json(await saveProductPhoto(c, await validBody(c, savePhotoSchema))),
  )
  // ADR-0030 §2: to the user's own open screens; the one open on the computer decides whether it uses it.
  .post("/scan", allow.signedIn, async (c) => {
    const scan = await validBody(c, forwardScanSchema);
    events.send(c.var.session.userId, "scan", scan);
    return c.json(scan);
  })
  // RF-US-06: the computer asks; the user's phone opens or closes its camera for it.
  .post("/phoneScan", allow.signedIn, async (c) => {
    const ask = await validBody(c, askPhoneScanSchema);
    events.send(c.var.session.userId, "phoneScan", ask);
    return c.json(ask);
  })
  // RF-IN-11, RF-US-04: the same for a product's photo, by whoever may save it.
  .post("/askProductPhoto", allow("products.edit"), async (c) =>
    c.json(await forwardPhotoAsk(c, await validBody(c, askProductPhotoSchema))),
  )
  .post("/productPhoto", allow("products.edit"), async (c) =>
    c.json(await forwardProductPhoto(c, await validBody(c, forwardProductPhotoSchema))),
  );
