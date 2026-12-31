// CU-04 RF-LP-18
import type { JSX } from "preact";
import { isMotionReduced } from "@modules/ui-kit/client/motion/isMotionReduced";
import { Button } from "@modules/ui-kit/client/ui/index";
import type { SupplierList } from "@shared/lists/types";
import { useLists } from "../useLists";

// RF-LP-18: the list in force and the file waiting for a parser are kept as they were uploaded; a list in force
// whose file was missing at start (a database restored on a new machine, RF-CF-07) has none to download.
export const canDownload = ({ state, fileUrl }: SupplierList): boolean =>
  state !== "rejected" && fileUrl !== undefined;

const drop: Keyframe[] = [
  { transform: "translateY(0)" },
  { transform: "translateY(5px) scaleY(0.86)", color: "var(--brand)", offset: 0.35 },
  { transform: "translateY(-2px)", color: "var(--brand)", offset: 0.65 },
  { transform: "translateY(0)" },
];

// The arrow drops into the tray once on every tap.
const dropArrow = (event: MouseEvent): void => {
  if (isMotionReduced()) return;
  const icon = (event.currentTarget as Element).querySelector("svg");
  icon?.animate(drop, { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
};

// «Descargar»: the file as it was uploaded. In a frame, without the word: it does not fit in the table at 1366 px.
export const DownloadButton = ({ list }: { list: SupplierList }): JSX.Element => {
  const lists = useLists();
  return (
    <Button
      size="sm"
      isIcon
      label={`Descargar ${list.file}`}
      tip="Descargar"
      icon="download"
      data-more="Descargar"
      onClick={(event) => {
        dropArrow(event);
        lists.download(list);
      }}
    />
  );
};
