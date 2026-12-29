// RF-SC-36: taking out of the device what nobody can read, asked before: it cannot be brought back. Leaving it is the main action.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { offlineSales } from "@domain/Offline/offlineSales";
import { unreadableTexts } from "@domain/Offline/unreadableTexts";
import { Button, Overlay, OverlayFoot, showFailure } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";

export interface DiscardUnreadableProps {
  // The ones on the list when it was opened.
  places: IDBValidKey[];
  onClose: () => void;
}

const isGone = (places: IDBValidKey[]): Promise<boolean> =>
  offlineSales.discard(places).then(
    () => true,
    () => false,
  );

const discard = async (places: IDBValidKey[]): Promise<void> => {
  if (await isGone(places)) return;
  const { failed, done } = unreadableTexts(places.length);
  showFailure({ text: failed, retriedText: done, isClosable: true, onRetry: () => isGone(places) });
};

export const DiscardUnreadable = ({ places, onClose }: DiscardUnreadableProps): JSX.Element => {
  const [isBusy, setIsBusy] = useState(false);
  const texts = unreadableTexts(places.length);
  const take = (): void => {
    setIsBusy(true);
    void discard(places).then(onClose);
  };
  return (
    <Overlay
      title={texts.ask}
      icon="circle-alert"
      foot={
        <OverlayFoot>
          <Button variant="plain" isBusy={isBusy} isDisabled={isBusy} onClick={take}>
            {texts.take}
          </Button>
          <Button variant="primary" data-cancel onClick={onClose}>
            {texts.leave}
          </Button>
        </OverlayFoot>
      }
      onClose={onClose}
    >
      <p class={text.body}>
        {texts.gone[0]} <b>{texts.gone[1]}</b>. {texts.when}
      </p>
      <p class={text.quiet}>{texts.audit}</p>
    </Overlay>
  );
};
