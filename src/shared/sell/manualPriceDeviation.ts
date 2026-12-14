// RF-PR-10: how far (in whole %) a manual price is from the suggested one, up or down; 0 while it is
// within the threshold of Administración. Beyond it, the sale goes to Anomalías.
export const manualPriceDeviation = (manualPrice: number, suggested: number, threshold: number): number => {
  const deviation = Math.round((100 * (manualPrice - suggested)) / suggested);
  return Math.abs(deviation) > threshold ? deviation : 0;
};
