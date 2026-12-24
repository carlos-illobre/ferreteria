// Mocks mode (ADR-0046): the server's catalog, already on the device; nothing changes and nothing is heard.
import type { CatalogChanges, FullCatalog } from "@shared/catalog/types";
import { mockRows } from "./mockRows";

export const getChanges = async (since: number): Promise<CatalogChanges> => ({
  databaseId: "invented",
  version: since,
  rows: [],
  deletedIds: [],
});

export const getFull = async (): Promise<FullCatalog> => ({
  databaseId: "invented",
  version: 1,
  rows: mockRows,
});

export const onCatalogChanged = (): (() => void) => () => undefined;

export const whenOnline = (): void => undefined;
