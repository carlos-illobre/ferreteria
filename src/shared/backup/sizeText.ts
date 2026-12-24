// CU-20 RF-CF-12, CU-03 RF-AN-03: a size as Drive says it, in «Copias de seguridad» and in Anomalías: «12,9 MB»,
// «128 MB», «1,4 GB».
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";

const MB = 1_000_000;

export const sizeText = (bytes: number): string => {
  const mb = bytes / MB;
  if (mb >= 1000) return `${formatDecimal(Math.round(mb / 100) / 10)} GB`;
  return `${formatDecimal(mb >= 100 ? Math.round(mb) : Math.round(mb * 10) / 10)} MB`;
};
