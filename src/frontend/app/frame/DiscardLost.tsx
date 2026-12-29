// RF-SC-25 RF-SC-36: taking out of the device what will never go in, asked before: it cannot be brought back. Leaving it is the main action.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { offlineSales } from "@domain/Offline/offlineSales";
import { lostTexts } from "@domain/Offline/lostTexts";
import { Button, Overlay, OverlayFoot, showFailure } from "@modules/ui-kit/client/ui/index";
import type { DiscardWhy } from "@shared/offline/types";
import text from "@modules/ui-kit/client/theme/text.module.css";

export interface DiscardLostProps {
  // The ones on the list when it was opened.
  places: IDBValidKey[];
  why: DiscardWhy;
  onClose: () => void;
}

const isGone = (places: IDBValidKey[], why: DiscardWhy): Promise<boolean> =>
  offlineSales.discard(places, why).then(
    () => true,
    () => false,
  );

const discard = async (places: IDBValidKey[], why: DiscardWhy): Promise<void> => {
  if (await isGone(places, why)) return;
  const { failed, done } = lostTexts[why](places.length);
  showFailure({ text: failed, retriedText: done, isClosable: true, onRetry: () => isGone(places, why) });
};

export const DiscardLost = ({ places, why, onClose }: DiscardLostProps): JSX.Element => {
  const [isBusy, setIsBusy] = useState(false);
  const texts = lostTexts[why](places.length);
  const take = (): void => {
    setIsBusy(true);
    void discard(places, why).then(onClose);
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
