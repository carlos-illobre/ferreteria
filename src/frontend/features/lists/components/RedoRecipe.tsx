// CU-04 RF-LP-02 ADR-0067 §7: «Rehacer la receta»: the list of a supplier is learnt again, over a copy: the prices of now go on meanwhile.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Overlay, OverlayFoot, Stack } from "@modules/ui-kit/client/ui/index";
import { redoSheetRecipe } from "../redoSheetRecipe";

export interface RedoRecipeProps {
  sheetId: string;
  supplier: string;
  onClose: () => void;
}

export const RedoRecipe = ({ sheetId, supplier, onClose }: RedoRecipeProps): JSX.Element => {
  const navigate = useNavigate();
  const [isSending, setIsSending] = useState(false);
  const redo = (): void => {
    setIsSending(true);
    void redoSheetRecipe(sheetId, navigate).finally(() => setIsSending(false));
  };
  return (
    <Overlay
      title={`¿Rehacer la receta de ${supplier}?`}
      icon="refresh-cw"
      foot={
        <OverlayFoot back={{ onClick: onClose }}>
          <Button variant="primary" isBusy={isSending} onClick={redo}>
            Rehacer la receta
          </Button>
        </OverlayFoot>
      }
      onClose={onClose}
    >
      <Stack>
        <p class={text.body}>
          {`La receta es la forma en que leemos las listas de ${supplier}. Rehacela si salen precios o productos equivocados.`}
        </p>
        <p class={text.body}>Lleva unos minutos. Después te volvemos a preguntar lo que no esté claro.</p>
        <span class={text.quiet}>Mientras tanto siguen los precios de ahora.</span>
      </Stack>
    </Overlay>
  );
};
