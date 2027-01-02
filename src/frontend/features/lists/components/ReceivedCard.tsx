// CU-04 RF-LP-02: the side card of Planillas while a sheet is processed (on the phone, the card on top).
import type { JSX } from "preact";
import { CardBody } from "@modules/ui-kit/client/ui/index";
import { isWorking } from "../createLists";
import { useLists } from "../useLists";
import { WorkingText } from "./PathWorking";

export const ReceivedCard = (): JSX.Element | null => {
  const sheet = useLists().unfinished.value.find(isWorking);
  return sheet ? (
    <CardBody gap="s4">
      <WorkingText file={sheet.file} isFirstTime />
    </CardBody>
  ) : null;
};
