// RF-SC-36 (CU-25): on the list, the sales nobody can read. Taking them out needs the permission and the server, which keeps who
// did it.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import { isCutHere } from "@domain/Offline/isCutHere";
import { unreadableTexts } from "@domain/Offline/unreadableTexts";
import { Button, List, ListItem, Notice, Tile } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { DiscardUnreadable } from "./DiscardUnreadable";

const Take = ({ label, onTake }: { label: string; onTake: () => void }): JSX.Element => {
  const isCut = isCutHere();
  return (
    <Button size="sm" isDisabled={isCut} tip={isCut ? "Necesita internet" : undefined} onClick={onTake}>
      {label}
    </Button>
  );
};

export const KeptUnreadable = ({ places }: { places: IDBValidKey[] }): JSX.Element => {
  const [isAsking, setIsAsking] = useState(false);
  const texts = unreadableTexts(places.length);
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
      {isAsking && <DiscardUnreadable places={places} onClose={() => setIsAsking(false)} />}
    </>
  );
};
