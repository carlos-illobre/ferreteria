// CU-04 RF-LP-21: the notice of a sheet on its way, for whoever is on another screen: once for each thing it says, so that the questions of one sheet, answered by
// somebody else one after the other, are one notice. Planillas and the sheet's own screen show it already.
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { ServerEvents } from "@shared/events/types";

type Changed = ServerEvents["listSheetChanged"];

const addressOf = ({ sheetId }: Changed): string => `/lists/path/${encodeURIComponent(sheetId)}`;

const isShown = (changed: Changed, path: string): boolean =>
  path.endsWith("/lists") || path.endsWith(addressOf(changed));

export const sheetNotices = (go: (address: string) => void): ((changed: Changed, path: string) => void) => {
  const told = new Map<string, string>();
  return (changed, path) => {
    const { sheetId, notice } = changed;
    if (!notice || told.get(sheetId) === notice.text) return;
    told.set(sheetId, notice.text);
    if (isShown(changed, path)) return;
    const action = { label: notice.action, onClick: () => go(addressOf(changed)) };
    showToast({ text: notice.text, icon: "file-spreadsheet", action });
  };
};
