// CU-04
// The browser's file chooser for the formats the readers know (RF-LP-10); choosing one imports it.
import type { JSX } from "preact";
import { useFilePick } from "@modules/ui-kit/client/ui/FilePick/useFilePick";
import { useLists } from "../useLists";

export const useListFile = (): { open: () => void; input: JSX.Element } => {
  const lists = useLists();
  return useFilePick({ accept: ".xlsx,.xls,.csv", onFile: (file) => lists.startImport(file) });
};
