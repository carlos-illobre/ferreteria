// A role's name folded for comparing: lowercase and without accents, so «Caja», «caja» and «CAJÁ» are the same
// name (RF-US-16).
export const roleNameKey = (name: string): string =>
  name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
