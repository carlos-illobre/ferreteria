import { useSales } from "./useSales";

// The change in the drawer; before opening, the usual one it will open with (sales.html OPEN).
export const useChange = (): number => {
  const { day, data } = useSales();
  return (day.value.opening ?? data.openingSample).change;
};
