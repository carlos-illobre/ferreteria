// RF-LP-19: the device's first download of the catalog, while it lasts: how much came (0–100) and
// whether it stopped for lack of connection (it goes on by itself when it comes back or on reopening).
export interface CatalogPrep {
  percent: number;
  isStopped: boolean;
}
