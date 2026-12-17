// CU-10
// The change in the drawer; before opening, the usual one it will open with.
import { useSales } from "./useSales";

export const useChange = (): number => {
  const { day, data } = useSales();
  return (day.value.opening ?? data.openingSample).change;
};
