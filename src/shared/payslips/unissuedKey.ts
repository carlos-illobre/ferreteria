// CU-26 RF-AN-01: the case of a receipt approved and not issued: once per approval, so one reviewed does not come back, and one approved
// again is another.
export const unissuedKey = ({ id, approvedAt }: { id: string; approvedAt: string }): string =>
  `${id}:${approvedAt}`;
