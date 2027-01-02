// CU-04 RF-LP-02: the side card of Planillas while a sheet is processed; on the phone, inside the card on top.
import type { JSX } from "preact";
import { CardBody, Stack } from "@modules/ui-kit/client/ui/index";
import { isWorking } from "../createLists";
import { useLists } from "../useLists";
import { WorkingText } from "./PathWorking";

const Text = (): JSX.Element | null => {
  const sheet = useLists().unfinished.value.find(isWorking);
  return sheet ? <WorkingText file={sheet.file} isFirstTime /> : null;
};

export const ReceivedCard = (): JSX.Element => (
  <CardBody gap="s4">
    <Text />
  </CardBody>
);

export const PhoneReceived = (): JSX.Element => (
  <Stack gap="s4">
    <Text />
  </Stack>
);
