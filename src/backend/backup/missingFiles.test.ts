// RF-CF-07, ADR-0048 §4: each kind of file that is missing leaves its row without it, read back as its screen reads
// it: a product or a customer as one that never had a photo or a logo, a report without that capture, a reading
// discarded, a sheet not imported gone with its anomaly closed and a sheet in force kept, with its prices, without
// its file.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  nameAsLogo,
  nameAsReading,
  nameAsShot,
  nameAsSheet,
  storeFile,
} from "@backend/app/fileOwnerFixtures";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import type { CatalogChanges } from "@shared/catalog/types";
import type { CustomersData } from "@shared/customers/types";
import type { Report } from "@shared/feedback/types";
import type { ListsData } from "@shared/lists/types";
import { rmSync } from "node:fs";
import { examplePhoto } from "@backend/reading/examplePhoto";
import {
  keptExample,
  lose,
  namePhoto,
  openSheetAnomalies,
  started,
  tape,
  unreadSheet,
} from "./missingFilesFixtures";

afterEach(() => {
  vi.restoreAllMocks();
});

const catalogVersion = async (app: TestApp): Promise<number> =>
  ((await (await app.request("/api/catalog/changes?since=0")).json()) as CatalogChanges).version;

describe("each kind of file that is missing (RF-CF-07)", () => {
  it("RF-CF-07: a product whose photo is missing has none, and the devices get it again without it", async () => {
    const app = await seededApp();
    const { thumb } = await namePhoto(app);
    const before = await catalogVersion(app);
    lose(app, thumb);
    await started(app);
    const changes = (await (
      await app.request(`/api/catalog/changes?since=${String(before)}`)
    ).json()) as CatalogChanges;
    expect(changes.rows).toEqual([expect.objectContaining({ id: tape, photoUrl: null, thumbUrl: null })]);
  });

  it("RF-CF-07: a customer whose logo is missing has none in Clientes", async () => {
    const app = await seededApp();
    const logo = storeFile(app, "webp");
    await nameAsLogo(app, logo);
    lose(app, logo);
    await started(app);
    const { customers } = (await (await app.request("/api/customers/customers")).json()) as CustomersData;
    expect(customers.find(({ id }) => id === `customer-${logo}`)).toMatchObject({ logoUrl: null });
  });

  it("RF-CF-07: a capture of Sugerencias that is missing is not shown; the report stays", async () => {
    const app = await seededApp();
    const shot = storeFile(app, "webp");
    await nameAsShot(app, shot);
    lose(app, shot);
    await started(app);
    const reports = (await (await app.request("/api/feedback/feedback")).json()) as Report[];
    expect(reports).toEqual([expect.objectContaining({ id: `report-${shot}`, shots: [] })]);
  });

  it("RF-CF-07: a reading waiting to be confirmed without its photo is discarded; its small record stays", async () => {
    const app = await seededApp();
    const photo = storeFile(app, "webp");
    await nameAsReading(app, photo, "invoice");
    lose(app, photo);
    await started(app);
    expect(await app.db.selectFrom("ai_reading").select(["kind", "file_hash"]).execute()).toEqual([
      { kind: "invoice", file_hash: null },
    ]);
  });

  it("RF-CF-07, RF-GE-10: an example for the AI test without its photo is discarded; Anomalías keeps the others", async () => {
    const app = await seededApp();
    await keptExample(app, "example-1");
    await keptExample(app, "example-2");
    rmSync(examplePhoto(app.filesDir, "example-2"));
    await started(app);
    expect(await app.db.selectFrom("ai_example").select("id").execute()).toEqual([{ id: "example-1" }]);
    expect((await app.request("/api/reading/example/example-1")).status).toBe(200);
    expect((await app.request("/api/reading/example/example-2")).status).toBe(404);
  });

  it.each(["pending", "rejected"] as const)(
    "RF-CF-07: a %s sheet without its file leaves Planillas with its anomaly closed",
    async (state) => {
      const app = await seededApp();
      lose(app, await unreadSheet(app, state), "csv");
      await started(app);
      const { lists } = (await (await app.request("/api/lists/lists")).json()) as ListsData;
      expect(lists).toEqual([]);
      expect(await openSheetAnomalies(app)).toEqual([]);
    },
  );

  it("RF-CF-07, RF-LP-18: the sheet in force without its file stays in Planillas with nothing to download", async () => {
    const app = await seededApp();
    const sheet = storeFile(app, "csv");
    await nameAsSheet(app, sheet);
    const prices = () => app.db.selectFrom("product").select(["id", "list_price_e4"]).execute();
    const before = await prices();
    lose(app, sheet, "csv");
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    await started(app);
    const [list] = ((await (await app.request("/api/lists/lists")).json()) as ListsData).lists;
    expect(list).toMatchObject({ supplier: "ERPA", file: "lista.csv", productCount: 1 });
    expect(list).not.toHaveProperty("fileUrl");
    expect(await prices()).toEqual(before);
    expect((await app.request(`/api/files/${sheet}.csv`)).status).toBe(404);
  });

  it("RF-LP-18: the sheet in force with its file is downloaded from Planillas", async () => {
    const app = await seededApp();
    const sheet = storeFile(app, "csv");
    await nameAsSheet(app, sheet);
    await started(app);
    const [list] = ((await (await app.request("/api/lists/lists")).json()) as ListsData).lists;
    expect(list?.fileUrl).toBe(`/api/files/${sheet}.csv`);
    expect((await app.request(list?.fileUrl ?? "")).status).toBe(200);
  });

  it("RF-CF-07: the imported sheet stays, so its prices rule; the log says how many files were missing", async () => {
    const app = await seededApp();
    await nameAsSheet(app, storeFile(app, "csv"));
    lose(app, await unreadSheet(app, "pending"), "csv");
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    await started(app);
    const { lists } = (await (await app.request("/api/lists/lists")).json()) as ListsData;
    expect(lists).toEqual([expect.objectContaining({ supplier: "ERPA", productCount: 1 })]);
    expect(log).toHaveBeenCalledWith("Archivos que faltan: 1; lo que los nombraba quedó sin ellos.");
  });
});
