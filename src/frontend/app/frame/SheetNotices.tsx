// CU-04 RF-LP-21 ADR-0067 §7: whoever may import lists hears on any screen that a sheet asks something or ended, with the button that takes there; and the
// number of the menu follows it.
import { useEffect } from "preact/hooks";
import { useSignalEffect } from "@preact/signals";
import { canDo } from "@domain/Access/canDo";
import { unansweredSheets } from "@domain/Lists/unansweredSheets";
import { getUnanswered, listenSheetChanged } from "@features/lists/api";
import { useNavigate } from "@lib/router/useNavigate";
import { sheetNotices } from "../sheetNotices";

const count = (): void =>
  void getUnanswered().then(
    (waiting) => void (unansweredSheets.value = waiting),
    () => undefined,
  );

export const SheetNotices = (): null => {
  const navigate = useNavigate();
  const canImport = canDo("lists.import");
  // Another account or other permissions: from 0 again.
  useSignalEffect(() => {
    unansweredSheets.value = 0;
    if (canDo("lists.import")) count();
  });
  useEffect(() => {
    if (!canImport) return undefined;
    const tell = sheetNotices(navigate);
    return listenSheetChanged((changed) => {
      count();
      if (changed) tell(changed, location.pathname);
    });
  }, [canImport]);
  return null;
};
