// CU-13 RF-GE-09: on the step of the photo, the lines of the delivery note that was cut wait for it, and the way back to them.
import type { JSX } from "preact";
import { linesText } from "@domain/LiveReading/liveStage";
import { Button, Notice } from "@modules/ui-kit/client/ui/index";
import { useReceive } from "../useReceive";
import { noteWords } from "./NoteStrip";

export const WaitingLines = (): JSX.Element | null => {
  const receive = useReceive();
  const count = receive.lines.value.length;
  if (!count) return null;
  const back = (
    <Button variant="soft" size="sm" onClick={receive.back}>
      Volver a lo leído
    </Button>
  );
  return (
    <Notice tone="info" icon="info" isInline action={back}>
      {`Ya hay ${linesText(count, noteWords)}: otra foto del mismo remito los completa.`}
    </Notice>
  );
};
