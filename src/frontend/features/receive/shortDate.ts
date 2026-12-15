// «2026-12-09» → «09/12/2026»; without the year, «09/12».
export const shortDate = (iso: string, hasYear = true): string => {
  const [year, month, day] = iso.split("-");
  return hasYear ? `${day}/${month}/${year}` : `${day}/${month}`;
};
