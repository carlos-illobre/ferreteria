// CU-20 RF-CF-12, CU-03 RF-AN-03: a size as Drive says it, in «Copias de seguridad» and in Anomalías: «12,9 MB»,
// «128 MB», «1,4 GB»; under 1 MB, «32 KB», never a 0 that looks like an empty copy.
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";

const KB = 1000;
const MB = 1_000_000;

export const sizeText = (bytes: number): string => {
  const kb = Math.round(bytes / KB);
  if (kb < 1000) return `${bytes > 0 ? Math.max(kb, 1) : 0} KB`;
  const mb = bytes / MB;
  if (mb >= 1000) return `${formatDecimal(Math.round(mb / 100) / 10)} GB`;
  return `${formatDecimal(mb >= 100 ? Math.round(mb) : Math.round(mb * 10) / 10)} MB`;
};
