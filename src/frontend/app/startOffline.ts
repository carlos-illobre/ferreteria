// CU-25 RF-SC-06 RF-SC-13: a page that opens for whoever is in: what this device kept goes, and what still waits is taken from the
// stock on its screens.
import { syncCatalog } from "@domain/DeviceCatalog/deviceCatalog";
import { soldHere } from "@domain/DeviceCatalog/soldHere";
import { enteredInCut } from "@domain/Offline/enteredInCut";
import { offlineSales } from "@domain/Offline/offlineSales";

export const startOffline = async (): Promise<void> => {
  enteredInCut.start();
  await offlineSales.start();
  const sales = await offlineSales.waiting();
  if (sales.length === 0) return;
  await syncCatalog();
  for (const { lines } of sales) soldHere(lines, 1);
};
