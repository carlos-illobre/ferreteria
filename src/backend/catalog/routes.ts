// Productos and the catalog on the device (CU-06, RF-VE-01, RF-VE-10, RF-IN-11, RF-US-06, RF-LP-19; ADR-0029,
// ADR-0030 §2): the screen, the rows changed since a version, the whole catalog, a barcode, a photo and the
// phone's scan for the computer, which asks for it.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { events } from "@backend/app/events";
import { saveFile } from "@backend/app/saveFile";
import { validBody } from "@backend/app/validBody";
import {
  askPhoneScanSchema,
  forwardScanSchema,
  saveBarcodeSchema,
  savePhotoSchema,
} from "@shared/catalog/schemas";
import { catalogChanges } from "./catalogChanges";
import { catalogScreen } from "./catalogScreen";
import { fullCatalog } from "./fullCatalog";
import { saveBarcode } from "./saveBarcode";
import { saveProductPhoto } from "./saveProductPhoto";

export const routes = new Hono<AppEnv>()
  .get("/catalog", async (c) => c.json(await catalogScreen(c.var.db)))
  .get("/changes", async (c) => c.json(await catalogChanges(c)))
  .get("/full", fullCatalog)
  .post("/barcode", async (c) => c.json(await saveBarcode(c, await validBody(c, saveBarcodeSchema))))
  // ADR-0026 §1: the photo and its thumbnail, each already shrunk to WebP on the device.
  .post("/photo", async (c) => c.json({ file: await saveFile(c, ["webp"]) }))
  .post("/savePhoto", async (c) => c.json(await saveProductPhoto(c, await validBody(c, savePhotoSchema))))
  // ADR-0030 §2: to the user's own open screens; the one open on the computer decides whether it uses it.
  .post("/scan", async (c) => {
    const scan = await validBody(c, forwardScanSchema);
    events.send(c.var.session.userId, "scan", scan);
    return c.json(scan);
  })
  // RF-US-06: the computer asks; the user's phone opens or closes its camera for it.
  .post("/phoneScan", async (c) => {
    const ask = await validBody(c, askPhoneScanSchema);
    events.send(c.var.session.userId, "phoneScan", ask);
    return c.json(ask);
  });
