// CU-22 RF-PN-11: «Traer de un archivo» a .bpmn or .xml made in another program. It is read here: what it changed is
// said, and a file that cannot be drawn is refused with why, without touching what is on screen. What comes in can
// be undone, and is saved with «Guardar».
import type { JSX } from "preact";
import { Button, showToast, useFilePick } from "@modules/ui-kit/client/ui/index";
import { fileNoticeText } from "../fileNoticeText";
import { fileRefusalText } from "../fileRefusalText";
import type { ProcessesStore } from "../ProcessesContext";
import { useProcesses } from "../useProcesses";

const bring = async (store: ProcessesStore, file: File): Promise<void> => {
  const read = store.canvas.current?.load(await file.text());
  if (!read) return;
  if ("code" in read) {
    store.refusal.value = fileRefusalText(read);
    store.layer.value = "refused";
    return;
  }
  const notices = read.notices.map(fileNoticeText);
  showToast({
    text: ["Se trajo el diagrama del archivo.", ...notices].join(" "),
    icon: "file-up",
    isOk: !notices.length,
  });
};

// The hidden field and what opens it, for the header's button, the phone's sheet and «Elegir otro archivo».
export const useBringFile = (): { open: () => void; input: JSX.Element } => {
  const store = useProcesses();
  return useFilePick({ accept: ".bpmn,.xml", onFile: (file) => void bring(store, file) });
};

export const BringFileButton = (): JSX.Element => {
  const pick = useBringFile();
  return (
    <>
      <Button variant="plain" size="sm" icon="file-up" onClick={pick.open}>
        Traer de un archivo
      </Button>
      {pick.input}
    </>
  );
};
