// CU-22 RF-PN-07: when an earlier version was saved, as «Volver a esta versión» says it: «del 12/03, 10:15», «de
// ayer, 17:25», «de hoy, 09:12».
export const versionWhenText = (savedWhen: string): string =>
  /^\d/.test(savedWhen) ? `del ${savedWhen}` : `de ${savedWhen.charAt(0).toLowerCase()}${savedWhen.slice(1)}`;
