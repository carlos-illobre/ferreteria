// RF-PR-03: «Falta el precio de 1 producto» / «… de 2 productos».
export const pendingText = (count: number): string =>
  `Falta el precio de ${count} ${count === 1 ? "producto" : "productos"}`;
