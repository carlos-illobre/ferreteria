// ADR-0026 §6, RNF-01: a stored file is served with its fixed type; only a catalog image (a product's photo, a
// customer's logo) stays in the browser's cache: a document photo or a capture does not outlive «Salir».
// RF-US-19 RF-US-24, ADR-0047 §3 (audit S1: SRV-5, UI-5): only to whoever holds the permission of a screen that
// shows it, also after the name was seen; a file no row names is not found.
import type { PermissionId } from "@modules/access/shared/types";
import { describe, expect, it } from "vitest";
import {
  nameAsLogo,
  nameAsProductPhoto,
  nameAsReading,
  nameAsSheet,
  nameAsShot,
  storeFile,
} from "./fileOwnerFixtures";
import { holdOnly } from "./permissionFixtures";
import { seededApp } from "./seededApp";
import type { TestApp } from "./testApp";

type Owned = (app: TestApp) => Promise<string>;

const webpOf =
  (name: (app: TestApp, hash: string) => Promise<void>): Owned =>
  async (app) => {
    const hash = storeFile(app, "webp");
    await name(app, hash);
    return `${hash}.webp`;
  };

const productPhoto = webpOf(nameAsProductPhoto);
const logo = webpOf(nameAsLogo);
const shot = webpOf(nameAsShot);
const invoicePhoto = webpOf((app, hash) => nameAsReading(app, hash, "invoice"));
const sheet: Owned = async (app) => {
  const hash = storeFile(app, "csv");
  await nameAsSheet(app, hash);
  return `${hash}.csv`;
};

const statusOf = async (app: TestApp, name: string): Promise<number> =>
  (await app.request(`/api/files/${name}`)).status;

describe("serveFile", () => {
  it("SRV-5 UI-5, RF-US-23: an account without roles does not get a capture of Sugerencias by its name", async () => {
    const app = await seededApp();
    const name = await shot(app);
    await holdOnly(app, []);
    expect(await statusOf(app, name)).toBe(403);
  });

  interface Shown {
    what: string;
    owned: Owned;
    readers: PermissionId[];
    other: PermissionId;
  }
  it.each<Shown>([
    {
      what: "a product's photo",
      ...{
        owned: productPhoto,
        readers: ["products.view", "count.save", "customers.view"],
        other: "feedback.manage",
      },
    },
    {
      what: "a customer's logo",
      owned: logo,
      readers: ["customers.view", "sell.charge"],
      other: "products.view",
    },
    { what: "a capture of Sugerencias", owned: shot, readers: ["feedback.manage"], other: "products.view" },
    {
      what: "an invoice's photo waiting for its reading",
      ...{ owned: invoicePhoto, readers: ["invoices.manage"], other: "receive.save" },
    },
    { what: "a supplier's sheet", owned: sheet, readers: ["lists.import"], other: "products.view" },
  ])("SRV-5 UI-5, ADR-0047 §3: $what, with the permission of a screen that shows it", async (shown) => {
    const app = await seededApp();
    const name = await shown.owned(app);
    for (const reader of shown.readers) {
      await holdOnly(app, [reader]);
      expect([reader, await statusOf(app, name)]).toEqual([reader, 200]);
    }
    await holdOnly(app, [shown.other]);
    expect(await statusOf(app, name)).toBe(403);
  });

  it("RF-US-24, SRV-5: a permission taken away leaves the files it showed on the next request", async () => {
    const app = await seededApp();
    const name = await shot(app);
    await holdOnly(app, ["feedback.manage"]);
    expect(await statusOf(app, name)).toBe(200);
    await holdOnly(app, ["products.view"]);
    expect(await statusOf(app, name)).toBe(403);
  });

  it("ADR-0026 §6, ADR-0047 §3: one content named by several rows, with the permission of any of their screens", async () => {
    const app = await seededApp();
    const name = await shot(app);
    const hash = name.slice(0, 64);
    await nameAsProductPhoto(app, hash);
    await nameAsReading(app, hash, "receipt");
    await nameAsReading(app, hash, "notebook");
    for (const reader of ["feedback.manage", "sell.charge", "expenses.manage", "sales.paper"] as const) {
      await holdOnly(app, [reader]);
      expect([reader, await statusOf(app, name)]).toEqual([reader, 200]);
    }
  });

  it("SRV-5: a stored file no row names is not found, not even for whoever may do everything", async () => {
    const app = await seededApp();
    expect(await statusOf(app, `${storeFile(app, "webp")}.webp`)).toBe(404);
    expect(await statusOf(app, `${storeFile(app, "csv")}.csv`)).toBe(404);
  });

  it("RNF-01 ADR-0026 §6: a capture or a sheet is not cached; a product's photo and a customer's logo are, for good", async () => {
    const app = await seededApp();
    const headersOf = async (name: string) => {
      const response = await app.request(`/api/files/${name}`);
      return [response.headers.get("Content-Type"), response.headers.get("Cache-Control")];
    };
    const forGood = "private, max-age=31536000, immutable";
    expect(await headersOf(await shot(app))).toEqual(["image/webp", "no-store"]);
    expect(await headersOf(await sheet(app))).toEqual(["text/csv", "no-store"]);
    expect(await headersOf(await logo(app))).toEqual(["image/webp", forGood]);
    expect(await headersOf(await productPhoto(app))).toEqual(["image/webp", forGood]);
  });
});
