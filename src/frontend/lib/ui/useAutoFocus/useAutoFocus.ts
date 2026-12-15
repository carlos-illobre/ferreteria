import type { RefObject } from "preact";
import { useEffect } from "preact/hooks";

// The one way to put the cursor in a field when it shows up (or when isOn turns true); `delay` waits
// for a layer to settle (a sheet sliding in). Replaces the focus() by hand of
// features/count/components/SearchRow.tsx (0), PickSheet.tsx (300), domain/SupplierPicker (60),
// domain/BarcodeScanner/ScanUnknown.tsx (0), features/sales/components/ReasonChips.tsx and
// domain/WriteOff/WriteOffReasons.tsx (30).
export const useAutoFocus = (ref: RefObject<HTMLElement | null>, isOn: boolean, delay = 0): void => {
  useEffect(() => {
    if (!isOn) return undefined;
    if (!delay) return void ref.current?.focus();
    const timer = setTimeout(() => ref.current?.focus(), delay);
    return () => clearTimeout(timer);
  }, [isOn]);
};
