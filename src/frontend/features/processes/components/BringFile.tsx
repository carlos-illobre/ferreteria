// CU-22 RF-PN-11: «Traer de un archivo»: the button and the hidden field; bringFile reads what is chosen.
import type { JSX } from "preact";
import { Button, useFilePick } from "@modules/ui-kit/client/ui/index";
import { bringFile } from "../bringFile";
import { useProcesses } from "../useProcesses";

// The hidden field and what opens it, for the header's button, the phone's sheet and «Elegir otro archivo».
export const useBringFile = (): { open: () => void; input: JSX.Element } => {
  const store = useProcesses();
  return useFilePick({ accept: ".bpmn,.xml", onFile: (file) => void bringFile(store, file) });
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
