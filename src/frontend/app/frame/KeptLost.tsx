// RF-SC-25 RF-SC-36 (CU-25): on the list, the sales that will never go in: nobody can read them, or their account was taken away. Taking them out needs the permission and the server, which keeps who
// did it.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import { isCutHere } from "@domain/Offline/isCutHere";
import { lostTexts } from "@domain/Offline/lostTexts";
import { Button, List, ListItem, Notice, Tile } from "@modules/ui-kit/client/ui/index";
import type { DiscardWhy } from "@shared/offline/types";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { DiscardLost } from "./DiscardLost";

const Take = ({ label, onTake }: { label: string; onTake: () => void }): JSX.Element => {
  const isCut = isCutHere();
  return (
    <Button size="sm" isDisabled={isCut} tip={isCut ? "Necesita internet" : undefined} onClick={onTake}>
      {label}
    </Button>
  );
};

export interface KeptLostProps {
  places: IDBValidKey[];
  why: DiscardWhy;
}

export const KeptLost = ({ places, why }: KeptLostProps): JSX.Element => {
  const [isAsking, setIsAsking] = useState(false);
  const texts = lostTexts[why](places.length);
  const canTake = canDo("anomalies.resolve");
  return (
    <>
      <Notice tone="urgent" icon="triangle-alert">
        <b>{texts.damaged}</b> {texts.ifKnown}
      </Notice>
      <List>
        <ListItem
          lead={<Tile icon="circle-alert" tone="urgent" />}
          end={canTake && <Take label={texts.take} onTake={() => setIsAsking(true)} />}
        >
          <div class={text.row}>{texts.name}</div>
          <div class={text.quiet}>{texts.detail}</div>
        </ListItem>
      </List>
      {!canTake && <Notice icon="info">{texts.needs}</Notice>}
      {isAsking && <DiscardLost places={places} why={why} onClose={() => setIsAsking(false)} />}
    </>
  );
};
